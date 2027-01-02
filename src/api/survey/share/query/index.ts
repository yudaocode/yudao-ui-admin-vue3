import type {
  SurveyAnswers,
  SurveyOption,
  SurveyQuotaRespVO,
  SurveySchema,
  SurveyStyleConfig
} from '@/api/survey/types'

import type { SurveyShareVerifyRespVO } from '../index'

import { buildShareHeaders, shareRequest } from '../request'

/** 公开查询页 Response VO */
export interface SurveyShareQueryRespVO {
  name: string // 查询页名称
  surveyTitle: string // 问卷标题
  hasPassword: boolean // 是否需要查询密码
  allowUpdate: boolean // 是否允许修改查询到的答卷
  conditions: {
    questionKey: string // 题目标识
    title: string // 题目标题
    type: string // 题型
    granularity?: string // 日期题的填写粒度，参见 SurveyDateGranularityEnum 枚举；其它题型为空
    options?: SurveyOption[] // 选项
  }[] // 查询条件
  style: SurveyStyleConfig // 外观
}

/** 公开查询页验证 Request VO */
export interface SurveyShareQueryVerifyReqVO {
  queryCode: string // 查询码
  password?: string // 查询密码，没有设置密码时不传
}

/** 公开查询 Request VO */
export interface SurveyShareQueryReqVO {
  conditions: SurveyAnswers // 条件值，键为题目标识
}

/** 公开查询答卷详情 Request VO */
export interface SurveyShareQueryAnswerReqVO extends SurveyShareQueryReqVO {
  answerId: number // 答卷编号
}

/** 公开查询答卷 Response VO */
export interface SurveyShareQueryAnswerRespVO {
  answerId: number // 答卷编号，查询详情与修改时传回
  answers: SurveyAnswers // 答案，只含可见题目
  endTime: Date // 提交时间
  auditStatus: number // 审核状态，参见 SurveyAnswerAuditStatusEnum 枚举
  reviewRemark: string | null // 审核意见，没有审核结论时为空
  checkInCode: string | null // 签到核销码，没有开启签到核销时为空
  checkInTime: Date | null // 核销时间，未核销时为空
  schema: SurveySchema // 答卷所属版本的问卷内容，只含可见题目
}

/** 公开查询答卷详情 Response VO */
export interface SurveyShareQueryAnswerDetailRespVO extends SurveyShareQueryAnswerRespVO {
  fields: Record<string, number> // 字段权限，参见 SurveyShareQueryFieldPermissionEnum 枚举
  quotas: SurveyQuotaRespVO[] // 可修改题目的名额余量
}

/** 公开查询修改答卷 Request VO */
export interface SurveyShareQueryUpdateReqVO extends SurveyShareQueryAnswerReqVO {
  answers: SurveyAnswers // 答案，仅含有变化的可改题目，值为 null 时清空
}

/** 查询公开查询页 */
export const getSurveyShareQuery = async (queryCode: string) => {
  return await shareRequest.get<SurveyShareQueryRespVO>({
    url: '/survey/share/query/get',
    params: { queryCode }
  })
}

/** 验证公开查询页，返回访问凭证；密码不正确时同样返回，之后查询不到答卷 */
export const verifySurveyShareQuery = async (data: SurveyShareQueryVerifyReqVO) => {
  return await shareRequest.post<SurveyShareVerifyRespVO>({
    url: '/survey/share/query/verify',
    data
  })
}

/** 按条件查询答卷列表 */
export const getSurveyShareQueryAnswerList = async (
  shareToken: string,
  data: SurveyShareQueryReqVO
) => {
  return await shareRequest.post<SurveyShareQueryAnswerRespVO[]>({
    url: '/survey/share/query/answer-list',
    data,
    headers: buildShareHeaders(shareToken)
  })
}

/** 查询待修改的答卷详情 */
export const getSurveyShareQueryAnswer = async (
  shareToken: string,
  data: SurveyShareQueryAnswerReqVO
) => {
  return await shareRequest.post<SurveyShareQueryAnswerDetailRespVO>({
    url: '/survey/share/query/get-answer',
    data,
    headers: buildShareHeaders(shareToken)
  })
}

/** 修改查询到的答卷 */
export const updateSurveyShareQueryAnswer = async (
  shareToken: string,
  data: SurveyShareQueryUpdateReqVO
) => {
  return await shareRequest.put<boolean>({
    url: '/survey/share/query/update-answer',
    data,
    headers: buildShareHeaders(shareToken)
  })
}
