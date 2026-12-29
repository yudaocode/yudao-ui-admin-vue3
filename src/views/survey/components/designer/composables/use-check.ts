import type { Ref } from 'vue'

import type { SurveySchema } from '@/api/survey/types'
import type { SurveyCheckItem } from '@/views/survey/components/schema'

import { publishCheckSurvey } from '@/api/survey/survey'
import {
  SurveyCheckTargetEnum,
  SurveyLogicActionEnum,
  SurveyPaginationModeEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'

const CHECK_DELAY = 400 // 合并短时间内多次检查的间隔，毫秒

/** 检查状态；pending 表示有未保存的修改，保存后才会检查 */
export type CheckStatus = 'checking' | 'failed' | 'pending' | 'success'

/** 获取不影响发布的提醒；发布检查只返回错误，不含这些提醒 */
function getWarnings({ questions, logicRules, style }: SurveySchema): SurveyCheckItem[] {
  const isBreak = (index: number) =>
    questions[index]?.type === SurveyQuestionTypeEnum.PAGE_BREAK || index < 0
  // 分页符仅在按分页符分页时生效
  const breaks =
    style.paginationMode === SurveyPaginationModeEnum.PAGE
      ? questions.filter(
          (_, index) => isBreak(index) && (isBreak(index - 1) || index === questions.length - 1)
        )
      : []
  const warnings: SurveyCheckItem[] = breaks.map(({ key }) => ({
    code: 'W01',
    level: 'WARN',
    target: SurveyCheckTargetEnum.QUESTION,
    message: '分页符位于首尾或连续出现，会产生空页',
    questionKey: key
  }))
  logicRules.forEach(({ id, action, conditions }, index) => {
    if (action === SurveyLogicActionEnum.SHOW && !conditions?.length) {
      warnings.push({
        code: 'W02',
        level: 'WARN',
        target: SurveyCheckTargetEnum.LOGIC,
        message: `第 ${index + 1} 条逻辑没有条件，目标题会一直显示`,
        ruleId: id
      })
    }
  })
  return warnings
}

/** 问卷检查：错误来自服务端对已保存草稿的发布检查，提醒按编辑中的内容实时计算 */
export function useCheck(
  surveyId: number,
  savedDocument: Ref<unknown>,
  schema: Ref<SurveySchema>,
  dirty: Ref<boolean>
) {
  const errors = shallowRef<SurveyCheckItem[]>([])
  const requestStatus = ref<Exclude<CheckStatus, 'pending'>>('checking')
  let disposed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined

  const checkItems = computed(() => [...errors.value, ...getWarnings(schema.value)])
  const checkStatus = computed<CheckStatus>(() =>
    dirty.value && requestStatus.value !== 'checking' ? 'pending' : requestStatus.value
  )

  /** 请求发布检查；失败时保留上次的错误 */
  async function sendCheck() {
    controller = new AbortController()
    const { signal } = controller
    try {
      const items = await publishCheckSurvey(surveyId, signal)
      if (signal.aborted) {
        return
      }
      errors.value = items.map((item) => ({ ...item, level: 'ERROR' }))
      requestStatus.value = 'success'
    } catch {
      // 已被新的检查取代或设计器已卸载时，不更新状态
      if (!signal.aborted) {
        requestStatus.value = 'failed'
      }
    }
  }

  /** 检查已保存的草稿，丢弃尚未完成的检查 */
  function check() {
    if (disposed) {
      return
    }
    clearTimeout(timer)
    controller?.abort()
    requestStatus.value = 'checking'
    timer = setTimeout(sendCheck, CHECK_DELAY)
  }

  /** 草稿载入或保存成功后重新检查 */
  watch(savedDocument, () => check())

  onScopeDispose(() => {
    disposed = true
    clearTimeout(timer)
    controller?.abort()
  })

  return {
    check,
    checkItems,
    checkStatus
  }
}
