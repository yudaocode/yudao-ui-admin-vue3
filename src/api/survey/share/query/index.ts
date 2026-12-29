import type {
  SurveyAnswers,
  SurveyOption,
  SurveyQuotaRespVO,
  SurveySchema,
  SurveyStyleConfig
} from '@/api/survey/types'

import request from '@/config/axios'

import { SHARE_REQUEST_CONFIG } from '../index'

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
    options?: SurveyOption[] // 选项
  }[] // 查询条件
  style: SurveyStyleConfig // 外观
}

/** 公开查询 Request VO */
export interface SurveyShareQueryReqVO {
  queryCode: string // 查询码
  password?: string // 查询密码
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
  return await request.get<SurveyShareQueryRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/query/get',
    params: { queryCode }
  })
}

/** 按条件查询答卷列表 */
export const getSurveyShareQueryAnswerList = async (data: SurveyShareQueryReqVO) => {
  return await request.post<SurveyShareQueryAnswerRespVO[]>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/query/answer-list',
    data
  })
}

/** 查询待修改的答卷详情 */
export const getSurveyShareQueryAnswer = async (data: SurveyShareQueryAnswerReqVO) => {
  return await request.post<SurveyShareQueryAnswerDetailRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/query/get-answer',
    data
  })
}

/** 修改查询到的答卷 */
export const updateSurveyShareQueryAnswer = async (data: SurveyShareQueryUpdateReqVO) => {
  return await request.put<boolean>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/query/update-answer',
    data
  })
}
