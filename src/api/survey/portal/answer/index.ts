import type {
  SurveyAnswers,
  SurveyFormQuotaRespVO,
  SurveyFormRespVO,
  SurveySchema,
  SurveyScoreResultVO,
  SurveySubmitRespVO,
  SurveyUploadRespVO
} from '@/api/survey/types'

import request from '@/config/axios'

/** 我的问卷提交 Request VO */
export interface SurveyPortalSubmitReqVO {
  surveyId: number // 问卷编号
  clientAnswerId: string // 提交标识，重试时保持不变
  version: number // 打开表单时的版本号
  answers: SurveyAnswers // 答案
  ext?: string // 外部透传参数
  duration: number // 作答用时，单位秒
}

/** 我的答卷 Response VO */
export interface SurveyPortalAnswerRespVO {
  clientAnswerId: string // 提交标识
  endTime: Date // 提交时间
  totalScore: number | null // 测评总分
  status: number // 状态，参见 SurveyAnswerStatusEnum 枚举
}

/** 我的答卷详情 Response VO */
export interface SurveyPortalAnswerDetailRespVO {
  schema: SurveySchema // 所属版本的问卷内容
  answers: SurveyAnswers // 答案
  evaluation: SurveyScoreResultVO | null // 测评结果
  endTime: Date // 提交时间
}

/** 查询内部填报表单 */
export const getPortalAnswerForm = async (id: number) => {
  return await request.get<SurveyFormRespVO>({ url: '/survey/portal/answer/get-form?id=' + id })
}

/** 查询内部问卷名额余量 */
export const getPortalAnswerQuota = async (id: number) => {
  return await request.get<SurveyFormQuotaRespVO>({
    url: '/survey/portal/answer/get-quota?id=' + id
  })
}

/** 提交内部答卷 */
export const submitPortalAnswer = async (data: SurveyPortalSubmitReqVO) => {
  return await request.post<SurveySubmitRespVO>({ url: '/survey/portal/answer/submit', data })
}

/** 上传内部填报文件 */
export const uploadPortalAnswerFile = async (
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
    url: '/survey/portal/answer/upload',
    data
  })
  return res.data
}

/** 查询我的答卷列表 */
export const getPortalAnswerList = async (surveyId: number) => {
  return await request.get<SurveyPortalAnswerRespVO[]>({
    url: '/survey/portal/answer/list',
    params: { surveyId }
  })
}

/** 查询我的答卷 */
export const getPortalAnswer = async (surveyId: number, clientAnswerId: string) => {
  return await request.get<SurveyPortalAnswerDetailRespVO>({
    url: '/survey/portal/answer/get',
    params: { surveyId, clientAnswerId }
  })
}
