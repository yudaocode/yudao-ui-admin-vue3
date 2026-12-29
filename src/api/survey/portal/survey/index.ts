import request from '@/config/axios'

/** 我的问卷 Response VO */
export interface SurveyPortalRespVO {
  surveyId: number // 问卷编号
  title: string // 问卷标题
  anonymous: boolean // 是否匿名
  endTime: Date | null // 截止时间
  submitCount: number // 已提交次数
  perRespondentLimit: number | null // 每人限填次数，空表示不限
  lastSubmitTime: Date | null // 最后提交时间，匿名问卷为空
  canSubmit: boolean // 是否可以继续提交
}

/** 查询待填问卷分页 */
export const getPortalSurveyTodoPage = async (params: PageParam) => {
  return await request.get<PageResult<SurveyPortalRespVO>>({
    url: '/survey/portal/survey/todo-page',
    params
  })
}

/** 查询已填问卷分页 */
export const getPortalSurveyDonePage = async (params: PageParam) => {
  return await request.get<PageResult<SurveyPortalRespVO>>({
    url: '/survey/portal/survey/done-page',
    params
  })
}
