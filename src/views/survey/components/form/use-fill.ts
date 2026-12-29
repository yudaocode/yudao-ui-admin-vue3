import type { SurveyAnswers, SurveyFormRespVO } from '@/api/survey/types'

import { useDebounceFn, useEventListener } from '@vueuse/core'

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

/** 填写过程：表单、答案、本地草稿与作答用时，公开填写与员工填写共用 */
export function useFill() {
  const form = shallowRef<SurveyFormRespVO>()
  const answers = shallowRef<SurveyAnswers>({})
  const restored = ref(false) // 是否恢复了草稿
  const dirty = ref(false) // 是否有未提交的填写内容

  let draftKey = ''
  let clientAnswerId = ''
  let baseDuration = 0 // 之前累计的作答秒数
  let startedAt = 0

  /** 获取累计作答秒数 */
  function getDuration(): number {
    return baseDuration + Math.max(0, Math.round((Date.now() - startedAt) / 1000))
  }

  /** 立即保存草稿 */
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
    restored.value = false
    dirty.value = false
  }

  /** 开始填写，有草稿时恢复 */
  function start(data: SurveyFormRespVO, key: string) {
    // 更换填写身份时，先保存原身份的草稿
    saveDraft()
    draftKey = key
    const schema = parseSchema(data.schema)
    resetSession()
    form.value = { ...data, schema }
    const draft = readDraft(key)
    answers.value = draft ? restoreAnswers(schema, draft.answers) : {}
    if (!draft) {
      return
    }
    clientAnswerId = draft.clientAnswerId
    baseDuration = draft.duration || 0
    restored.value = !isEmptyValue(answers.value)
    dirty.value = restored.value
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

  /** 组装提交内容 */
  function getSubmitData(data: SurveyAnswers) {
    return {
      clientAnswerId,
      version: form.value!.version,
      answers: data,
      duration: getDuration()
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
    dirty,
    start,
    replaceForm,
    updateQuotas,
    updateAnswers,
    restart,
    clear,
    saveDraft,
    getSubmitData,
    finish
  }
}
