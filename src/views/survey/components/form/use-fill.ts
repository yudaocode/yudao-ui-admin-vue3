import type { SurveyAnswers, SurveyFormRespVO, SurveySchema } from '@/api/survey/types'

import { useDebounceFn, useEventListener } from '@vueuse/core'

import { SurveyDraftSourceEnum } from '@/utils/constants'
import { isEmptyValue, parseSchema } from '@/views/survey/components/schema'
import {
  createClientAnswerId,
  readDraft,
  removeDraft,
  removeSensitiveAnswers,
  restoreAnswers,
  writeDraft
} from '@/views/survey/utils'

const SAVE_DELAY = 500 // 停止输入后保存草稿的延迟，毫秒

/** 填写过程：表单、答案、草稿恢复与作答用时，公开填写与员工填写共用 */
export function useFill() {
  const form = shallowRef<SurveyFormRespVO>()
  const answers = shallowRef<SurveyAnswers>({})
  const restoredSource = ref<'' | 'cloud' | 'last_answer' | 'local'>('') // 已填内容的恢复来源，空表示没有恢复
  const restored = computed(() => restoredSource.value !== '')
  const dirty = ref(false) // 是否有未提交的填写内容

  let draftKey = ''
  let clientAnswerId = ''
  let baseDuration = 0 // 之前累计的作答秒数
  let startedAt = 0

  /** 获取累计作答秒数 */
  function getDuration(): number {
    return baseDuration + Math.max(0, Math.round((Date.now() - startedAt) / 1000))
  }

  /** 立即保存草稿到本机 */
  function saveDraft() {
    if (!form.value || !dirty.value) {
      return
    }
    writeDraft(draftKey, {
      clientAnswerId,
      version: form.value.version,
      answers: removeSensitiveAnswers(form.value.schema, answers.value),
      duration: getDuration(),
      savedAt: Date.now()
    })
  }

  const saveDraftLater = useDebounceFn(saveDraft, SAVE_DELAY)

  /** 重新计时并使用新的提交标识 */
  function resetSession() {
    clientAnswerId = createClientAnswerId()
    baseDuration = 0
    startedAt = Date.now()
    restoredSource.value = ''
    dirty.value = false
  }

  /** 恢复已填内容：依次取云端草稿、本机草稿、上次提交的答卷 */
  function restore(data: SurveyFormRespVO, schema: SurveySchema) {
    const prefill = restoreAnswers(schema, data.draftAnswers ?? {})
    const prefilled = !isEmptyValue(prefill)
    // 1. 云端草稿；同时覆盖本机草稿，避免两份内容不一致
    if (prefilled && data.draftSource === SurveyDraftSourceEnum.DRAFT) {
      answers.value = prefill
      baseDuration = data.draftDuration || 0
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

  /** 开始填写，有草稿或上次答卷时恢复 */
  function start(data: SurveyFormRespVO, key: string) {
    // 更换填写身份时，先保存原身份的草稿
    saveDraft()
    draftKey = key
    const schema = parseSchema(data.schema)
    resetSession()
    form.value = { ...data, schema }
    answers.value = {}
    restore(data, schema)
  }

  /** 保存草稿并清空当前填写，切换问卷时使用 */
  function clear() {
    saveDraft()
    draftKey = ''
    form.value = undefined
    answers.value = {}
    resetSession()
  }

  /** 更换为新版本的表单，按题目 Key 保留已填内容 */
  function replaceForm(data: SurveyFormRespVO) {
    const schema = parseSchema(data.schema)
    form.value = { ...data, schema }
    answers.value = restoreAnswers(schema, answers.value)
    saveDraft()
  }

  /** 更新名额余量 */
  function updateQuotas(data: Pick<SurveyFormRespVO, 'quotas' | 'serverTime'>) {
    if (form.value) {
      form.value = { ...form.value, quotas: data.quotas, serverTime: data.serverTime }
    }
  }

  /** 更新答案 */
  function updateAnswers(data: SurveyAnswers) {
    answers.value = data
    dirty.value = true
  }

  /** 放弃草稿，重新填写 */
  function restart() {
    removeDraft(draftKey)
    resetSession()
    answers.value = {}
  }

  /** 组装云端暂存内容 */
  function getDraftData(data: SurveyAnswers) {
    return {
      version: form.value!.version,
      answers: data,
      duration: getDuration()
    }
  }

  /** 组装提交内容 */
  function getSubmitData(data: SurveyAnswers) {
    return {
      clientAnswerId,
      ...getDraftData(data)
    }
  }

  /** 提交成功，清除草稿 */
  function finish() {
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

  onBeforeUnmount(saveDraft)

  return {
    form,
    answers,
    restored,
    restoredSource,
    dirty,
    start,
    replaceForm,
    updateQuotas,
    updateAnswers,
    restart,
    clear,
    saveDraft,
    getDraftData,
    getSubmitData,
    finish
  }
}
