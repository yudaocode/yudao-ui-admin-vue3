import type { SurveyAnswerPageReqVO, SurveyAnswerRespVO } from '@/api/survey/answer'
// TODO @AI：可以没有这个么？先讨论，因为 yudao 貌似一般没这个。有没类似的模块，采用了这个方式呀。

import { SurveyAnswerStatusEnum } from '@/utils/constants'

/** 所选状态是否支持题目条件；只有有效答卷写入题目投影，其它状态按题目筛选总是没有结果 */
export function isQuestionFilterSupported(status?: number): boolean {
  return !status || status === SurveyAnswerStatusEnum.VALID
}

/** 答卷列表查询；查询成功后条件才生效，翻页与导出使用已生效的条件 */
export function useAnswerQuery(
  loadPage: (params: SurveyAnswerPageReqVO) => Promise<PageResult<SurveyAnswerRespVO>>
) {
  const loading = ref(false)
  const failed = ref(false)
  const total = ref(0)
  const list = ref<SurveyAnswerRespVO[]>([])
  const appliedParams = shallowRef<SurveyAnswerPageReqVO>() // 当前列表对应的完整查询参数
  let latestParams: SurveyAnswerPageReqVO | undefined // 最近一次提交的查询参数，可能还没有生效

  /** 提交查询；先发起的查询后返回时丢弃，避免列表与条件不对应 */
  async function query(params: SurveyAnswerPageReqVO) {
    // 复制一份，之后修改表单不影响本次查询
    const current: SurveyAnswerPageReqVO = {
      ...params,
      endTime: params.endTime ? [...params.endTime] : undefined
    }
    latestParams = current
    loading.value = true
    failed.value = false
    try {
      const data = await loadPage(current)
      if (latestParams !== current) {
        return
      }
      list.value = data.list
      total.value = data.total
      appliedParams.value = current
    } catch {
      // 失败时保留原来生效的条件，由页面提供重试
      if (latestParams === current) {
        failed.value = true
      }
    } finally {
      if (latestParams === current) {
        loading.value = false
      }
    }
  }

  /** 按最近一次提交的条件重新查询，用于重试与刷新 */
  async function reload(params: Partial<SurveyAnswerPageReqVO> = {}) {
    if (!latestParams) {
      return
    }
    await query({ ...latestParams, ...params })
  }

  /** 按已生效的条件翻页 */
  async function changePage(page: PageParam) {
    if (!appliedParams.value) {
      return
    }
    await query({ ...appliedParams.value, ...page })
  }

  return {
    appliedParams,
    changePage,
    failed,
    list,
    loading,
    query,
    reload,
    total
  }
}
