import type {
  SurveyAnswers,
  SurveyFormRespVO,
  SurveyOption,
  SurveySchema
} from '@/api/survey/types'

import type { UrlPrefillQuery } from './url-prefill'

import { useDebounceFn, useEventListener } from '@vueuse/core'
import { ElMessageBox } from 'element-plus'

import { isNumber } from '@/utils'
import { SurveyDraftSourceEnum, SurveyLogicActionEnum } from '@/utils/constants'
import {
  buildDrawnSchema,
  createDefaultAnswers,
  evaluateLogic,
  isEmptyValue,
  parseSchema
} from '@/views/survey/components/schema'
import {
  createClientAnswerId,
  getSurveyText,
  readDraft,
  removeDraft,
  removeSensitiveAnswers,
  restoreAnswers,
  writeDraft
} from '@/views/survey/utils'

import { confirmByText } from './confirm'
import { createUrlPrefillAnswers } from './url-prefill'
import { useSurveyLocale } from './use-survey-locale'

const SAVE_DELAY = 500 // 停止输入后保存草稿的延迟，毫秒

export const DEFAULT_SUBMIT_CONFIRM_MESSAGE = getSurveyText(undefined, 'submitConfirm') // 没有设置提示语时的提交确认提示

/** 填写过程：表单、答案、草稿恢复与作答用时，公开填写与员工填写共用 */
export function useFill() {
  const message = useMessage()

  const form = shallowRef<SurveyFormRespVO>() // 问卷原文，答案的恢复、保存与提交都以此为准
  const { locale, locales, localized, requestedLocale, t } = useSurveyLocale(() => form.value)
  const answers = shallowRef<SurveyAnswers>({})
  const smsCodes = shallowRef<Record<string, string>>({}) // 短信验证码，题目 Key → 验证码；不保存到草稿
  const restoredSource = ref<'' | 'cloud' | 'last_answer' | 'local'>('') // 已填内容的恢复来源，空表示没有恢复
  const restored = computed(() => restoredSource.value !== '')
  const dirty = ref(false) // 是否有未提交的填写内容
  const switchScreenCount = ref(0) // 已累计的切屏次数，只在开启切屏监测时累加

  let draftKey = ''
  let prefillQuery: UrlPrefillQuery = {} // 链接参数，用于预填新答卷
  let clientAnswerId = ''
  let baseDuration = 0 // 之前累计的作答秒数
  let startedAt = 0
  let finished = false // 是否已提交，之后不再保存草稿
  let submitConfirming = false // 是否正在展示提交确认框

  /** 获取累计作答秒数 */
  function getDuration(): number {
    return baseDuration + Math.max(0, Math.round((Date.now() - startedAt) / 1000))
  }

  /** 按服务端确认的已用时校准计时，避免与服务端的限时、最短时长校验不一致；服务端没有返回时沿用本机计时 */
  function syncDuration({ answerTimeLimit, elapsedDuration }: SurveyFormRespVO) {
    if (!isNumber(elapsedDuration)) {
      return
    }
    // 答题限时从首次打开开始计算，离开页面的时间也计入；最短时长只计实际作答的时间
    baseDuration = answerTimeLimit ? elapsedDuration : Math.min(getDuration(), elapsedDuration)
    startedAt = Date.now()
  }

  /** 立即保存草稿到本机；还没作答时，只保存答题限时的用时与切屏次数，避免刷新页面后重新累计 */
  function saveDraft() {
    if (!form.value || finished) {
      return
    }
    if (!dirty.value && !form.value.answerTimeLimit && switchScreenCount.value === 0) {
      return
    }
    writeDraft(draftKey, {
      clientAnswerId,
      version: form.value.version,
      answers: dirty.value ? removeSensitiveAnswers(form.value.schema, answers.value) : {},
      duration: getDuration(),
      switchScreenCount: switchScreenCount.value,
      savedAt: Date.now()
    })
  }

  const saveDraftLater = useDebounceFn(saveDraft, SAVE_DELAY)

  /** 重新计时并使用新的提交标识 */
  function resetSession() {
    clientAnswerId = createClientAnswerId()
    baseDuration = 0
    startedAt = Date.now()
    switchScreenCount.value = 0
    smsCodes.value = {}
    restoredSource.value = ''
    dirty.value = false
    finished = false
  }

  /** 创建新答卷的初始答案：题目的默认值，再由链接参数覆盖 */
  function createInitialAnswers(schema: SurveySchema): SurveyAnswers {
    return createDefaultAnswers(schema, createUrlPrefillAnswers(schema, prefillQuery))
  }

  /** 恢复已累计的切屏次数，取本机与云端草稿中较大的，避免刷新页面或换设备后清零 */
  function restoreSwitchScreenCount(data: SurveyFormRespVO) {
    if (data.switchScreenMonitorEnabled) {
      switchScreenCount.value = Math.max(
        switchScreenCount.value,
        readDraft(draftKey)?.switchScreenCount ?? 0,
        data.draftSwitchScreenCount ?? 0
      )
    }
  }

  /** 累加切屏次数，并立即保存 */
  function increaseSwitchScreenCount() {
    switchScreenCount.value++
    saveDraft()
  }

  /** 恢复已填内容：依次取云端草稿、本机草稿、上次提交的答卷 */
  function restore(data: SurveyFormRespVO, schema: SurveySchema) {
    const prefill = restoreAnswers(schema, data.draftAnswers ?? {})
    const prefilled = !isEmptyValue(prefill)
    // 1. 云端草稿；同时覆盖本机草稿，避免两份内容不一致
    if (prefilled && data.draftSource === SurveyDraftSourceEnum.DRAFT) {
      answers.value = prefill
      baseDuration = data.draftDuration || 0
      if (data.answerTimeLimit) {
        // 暂存之后可能继续作答过，取较长的用时，避免刷新页面后剩余时间变多
        baseDuration = Math.max(baseDuration, readDraft(draftKey)?.duration || 0)
      }
      restoredSource.value = 'cloud'
      dirty.value = true
      saveDraft()
      return
    }
    // 2. 本机草稿
    const draft = readDraft(draftKey)
    if (draft) {
      clientAnswerId = draft.clientAnswerId
      baseDuration = draft.duration || 0
      answers.value = restoreAnswers(schema, draft.answers)
      if (!isEmptyValue(answers.value)) {
        restoredSource.value = 'local'
        dirty.value = true
        return
      }
    }
    // 3. 上次提交的答卷；修改前不算未提交的内容，离开时不提醒
    if (prefilled && data.draftSource === SurveyDraftSourceEnum.LAST_ANSWER) {
      answers.value = prefill
      restoredSource.value = 'last_answer'
    }
  }

  /**
   * 开始填写，有草稿或上次答卷时恢复；没有已填内容时使用链接参数与题目的默认值，这部分不算未提交的内容
   *
   * @param data 表单
   * @param key 本机草稿的键
   * @param query 链接参数，按题目 Key 预填
   */
  function start(data: SurveyFormRespVO, key: string, query: UrlPrefillQuery = {}) {
    // 更换填写身份时，先保存原身份的草稿
    saveDraft()
    draftKey = key
    prefillQuery = query
    const schema = parseSchema(data.schema)
    resetSession()
    form.value = { ...data, schema }
    answers.value = {}
    restoreSwitchScreenCount(data)
    const drawnSchema = buildDrawnSchema(schema, data.drawnQuestionKeys)
    restore(data, drawnSchema)
    syncDuration(data)
    if (!restored.value) {
      answers.value = createInitialAnswers(drawnSchema)
    }
  }

  /** 保存草稿并清空当前填写，切换问卷时使用 */
  function clear() {
    closeSubmitConfirm()
    saveDraft()
    draftKey = ''
    prefillQuery = {}
    form.value = undefined
    answers.value = {}
    resetSession()
  }

  /** 更换为新版本的表单，按题目 Key 保留已填内容；尚未填写时改用新版本的初始答案 */
  function replaceForm(data: SurveyFormRespVO) {
    const schema = parseSchema(data.schema)
    const drawnSchema = buildDrawnSchema(schema, data.drawnQuestionKeys)
    form.value = { ...data, schema }
    answers.value =
      dirty.value || restored.value
        ? restoreAnswers(drawnSchema, answers.value)
        : createInitialAnswers(drawnSchema)
    syncDuration(data)
    restoreSwitchScreenCount(data)
    saveDraft()
  }

  /** 更新名额余量 */
  function updateQuotas(data: Pick<SurveyFormRespVO, 'quotas' | 'serverTime'>) {
    if (form.value) {
      form.value = { ...form.value, quotas: data.quotas, serverTime: data.serverTime }
    }
  }

  /**
   * 把搜索到的新选项并入题目，使其可以选择与保存；选项在打开表单后才新增时使用
   *
   * 与其它题目有选项关联的题目不处理，新选项在关联的题目中不存在，会被误认为始终显示的固定项
   */
  function mergeOptions(questionKey: string, options: SurveyOption[]) {
    if (!form.value) {
      return
    }
    const { schema } = form.value
    const question = schema.questions.find((item) => item.key === questionKey)
    const keys = new Set((question?.options ?? []).map((option) => option.key))
    const added = options.filter((option) => !keys.has(option.key))
    const linked = schema.logicRules.some(
      ({ action, sourceQuestionKey, targetQuestionKey }) =>
        action === SurveyLogicActionEnum.SHOW_OPTIONS &&
        [sourceQuestionKey, targetQuestionKey].includes(questionKey)
    )
    if (!question || linked || added.length === 0) {
      return
    }
    const questions = schema.questions.map((item) =>
      item === question ? { ...item, options: [...(item.options ?? []), ...added] } : item
    )
    form.value = { ...form.value, schema: { ...schema, questions } }
  }

  /** 更新答案 */
  function updateAnswers(data: SurveyAnswers) {
    answers.value = data
    dirty.value = true
  }

  /** 放弃草稿，重新填写；答题限时的用时与切屏次数继续累计，不能借此清零 */
  function restart() {
    const duration = form.value?.answerTimeLimit ? getDuration() : 0
    const count = switchScreenCount.value
    removeDraft(draftKey)
    resetSession()
    baseDuration = duration
    switchScreenCount.value = count
    answers.value = form.value
      ? createInitialAnswers(buildDrawnSchema(form.value.schema, form.value.drawnQuestionKeys))
      : {}
  }

  /** 组装云端暂存内容 */
  function getDraftData(data: SurveyAnswers) {
    return {
      version: form.value!.version,
      drawnQuestionKeys: form.value!.drawnQuestionKeys ?? undefined,
      answers: data,
      duration: getDuration(),
      switchScreenCount: switchScreenCount.value
    }
  }

  /** 获取随答卷提交的短信验证码，只包含已作答的题目；没有时不提交 */
  function getSubmitSmsCodes(data: SurveyAnswers): Record<string, string> | undefined {
    const entries = Object.entries(smsCodes.value).filter(
      ([key, code]) => code && !isEmptyValue(data[key])
    )
    return entries.length > 0 ? Object.fromEntries(entries) : undefined
  }

  /** 组装提交内容；autoSubmit 表示答题限时结束，或切屏达到上限后的自动提交 */
  function getSubmitData(data: SurveyAnswers, autoSubmit = false) {
    return {
      clientAnswerId,
      ...getDraftData(data),
      smsCodes: getSubmitSmsCodes(data),
      autoSubmit
    }
  }

  /** 校验最短答题时长，不足时提示还需作答的秒数；甄别淘汰的答卷不限制 */
  function validateDuration(data: SurveyAnswers): boolean {
    const { drawnQuestionKeys, minAnswerDuration, schema } = form.value!
    const remaining = (minAnswerDuration ?? 0) - getDuration()
    if (
      remaining <= 0 ||
      evaluateLogic(buildDrawnSchema(schema, drawnQuestionKeys), data).finish === 'screen'
    ) {
      return true
    }
    message.warning(t('minDuration', { min: minAnswerDuration ?? 0, remaining }))
    return false
  }

  /** 手动提交前的二次确认，没有开启时直接通过；自动提交不调用 */
  async function confirmSubmit(): Promise<boolean> {
    if (!form.value?.submitConfirmEnabled) {
      return true
    }
    submitConfirming = true
    try {
      await confirmByText(t, form.value.submitConfirmMessage || t('submitConfirm'))
      return true
    } catch {
      return false
    } finally {
      submitConfirming = false
    }
  }

  /** 关闭提交确认框，手动提交随之中止；自动提交、切换问卷或离开页面时使用 */
  function closeSubmitConfirm() {
    // 只在展示提交确认框时关闭，避免误关离开页面等其它确认框
    if (submitConfirming) {
      submitConfirming = false
      ElMessageBox.close()
    }
  }

  /** 提交成功，清除草稿 */
  function finish() {
    finished = true
    dirty.value = false
    removeDraft(draftKey)
  }

  /** 填写后延迟保存草稿 */
  watch(answers, () => {
    if (dirty.value) {
      saveDraftLater()
    }
  })

  /** 手机切到后台时页面可能直接被回收，不等待延迟保存 */
  useEventListener(document, 'visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveDraft()
    }
  })

  onBeforeUnmount(() => {
    closeSubmitConfirm()
    saveDraft()
  })

  return {
    form,
    locale,
    locales,
    localized,
    requestedLocale,
    t,
    answers,
    smsCodes,
    restored,
    restoredSource,
    dirty,
    switchScreenCount,
    start,
    replaceForm,
    updateQuotas,
    mergeOptions,
    updateAnswers,
    restart,
    clear,
    saveDraft,
    increaseSwitchScreenCount,
    getDuration,
    getDraftData,
    getSubmitData,
    validateDuration,
    confirmSubmit,
    closeSubmitConfirm,
    finish
  }
}
