import type {
  SurveyFormQuotaRespVO,
  SurveyFormRespVO,
  SurveySubmitRespVO,
  SurveyScoreResultVO,
  SurveyUploadRespVO
} from '@/api/survey/public'
import type { SurveyAnswers, SurveySchema } from '@/api/survey/types'

import request from '@/config/axios'

/** 我的问卷 Response VO */
export interface SurveyMyRespVO {
  surveyId: number // 问卷编号
  title: string // 问卷标题
  anonymous: boolean // 是否匿名
  endTime: Date | null // 截止时间
  submitCount: number // 已提交次数
  perTargetLimit: number | null // 每人限填次数，空表示不限
  lastSubmitTime: Date | null // 最后提交时间，匿名问卷为空
  canSubmit: boolean // 是否可以继续提交
}

/** 我的问卷提交 Request VO */
export interface SurveyMySubmitReqVO {
  surveyId: number // 问卷编号
  clientAnswerId: string // 提交标识，重试时保持不变
  version: number // 打开表单时的版本号
  answers: SurveyAnswers // 答案
  ext?: string // 外部透传参数
  duration: number // 作答用时，单位秒
}

/** 我的答卷 Response VO */
export interface SurveyMyAnswerRespVO {
  clientAnswerId: string // 提交标识
  endTime: Date // 提交时间
  totalScore: number | null // 测评总分
  status: number // 状态，参见 SurveyAnswerStatusEnum 枚举
}

/** 我的答卷详情 Response VO */
export interface SurveyMyAnswerDetailRespVO {
  schema: SurveySchema // 所属版本的问卷内容
  answers: SurveyAnswers // 答案
  evaluation: SurveyScoreResultVO | null // 测评结果
  endTime: Date // 提交时间
}

/** 查询待填问卷分页 */
export const getMySurveyTodoPage = async (params: PageParam) => {
  return await request.get<PageResult<SurveyMyRespVO>>({ url: '/survey/my/todo-page', params })
}

/** 查询已填问卷分页 */
export const getMySurveyDonePage = async (params: PageParam) => {
  return await request.get<PageResult<SurveyMyRespVO>>({ url: '/survey/my/done-page', params })
}

/** 查询内部填报表单 */
export const getMySurveyForm = async (id: number) => {
  return await request.get<SurveyFormRespVO>({ url: '/survey/my/get-form?id=' + id })
}

/** 查询内部问卷名额余量 */
export const getMySurveyQuota = async (id: number) => {
  return await request.get<SurveyFormQuotaRespVO>({ url: '/survey/my/get-quota?id=' + id })
}

/** 提交内部答卷 */
export const submitMySurvey = async (data: SurveyMySubmitReqVO) => {
  return await request.post<SurveySubmitRespVO>({ url: '/survey/my/submit', data })
}

/** 上传内部填报文件 */
export const uploadMySurveyFile = async (
  surveyId: number,
  questionKey: string,
  file: File,
  version?: number
) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  if (version !== undefined) {
    data.append('version', String(version))
  }
  data.append('questionKey', questionKey)
  data.append('file', file)
  const res = await request.upload<IResponse<SurveyUploadRespVO>>({
    url: '/survey/my/upload',
    data
  })
  return res.data
}

/** 查询我的答卷列表 */
export const getMySurveyAnswerList = async (surveyId: number) => {
  return await request.get<SurveyMyAnswerRespVO[]>({
    url: '/survey/my/answer-list',
    params: { surveyId }
  })
}

/** 查询我的答卷 */
export const getMySurveyAnswer = async (surveyId: number, clientAnswerId: string) => {
  return await request.get<SurveyMyAnswerDetailRespVO>({
    url: '/survey/my/get-answer',
    params: { surveyId, clientAnswerId }
  })
}
