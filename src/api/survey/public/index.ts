import type {
  SurveyAnswers,
  SurveyOption,
  SurveySchema,
  SurveyStyleConfig
} from '@/api/survey/types'
import type { SurveyQuestionStatRespVO } from '@/api/survey/statistics'
import type { AreaNodeRespVO } from '@/api/system/area'
import type { CaptchaRequest, CaptchaRespVO } from '@/components/captcha/utils/request'

import { createRequest } from '@/config/axios/createRequest'

/** 公开接口的业务错误，code 供页面区分版本过期、名额已满等场景 */
export class SurveyPublicError extends Error {
  code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'SurveyPublicError'
    this.code = code
  }
}

const PUBLIC_AXIOS_CONFIG = {
  baseURL: import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL,
  timeout: 30000,
  withCredentials: false
} // 公开接口不携带登录令牌与租户，也不触发令牌刷新
const CAPTCHA_ERROR_CODE = 'REQUEST_ERROR' // 请求未得到验证码响应
const CAPTCHA_ERROR_MESSAGE = '验证码请求失败，请稍后重试'

const publicRequest = createRequest({
  axiosConfig: PUBLIC_AXIOS_CONFIG,
  transformResponse: (response) => {
    const { code, data, msg } = response.data ?? {}
    if (code !== 0) {
      throw new SurveyPublicError(code ?? 500, msg || '系统繁忙，请稍后再试')
    }
    return data
  }
})

const captchaRequest = createRequest({
  axiosConfig: PUBLIC_AXIOS_CONFIG,
  transformResponse: (response): CaptchaRespVO => {
    // 正常时为验证码响应，被全局异常或限流拦截时为 CommonResult
    const body = response.data
    if (body?.repCode) {
      return body
    }
    return {
      repCode: CAPTCHA_ERROR_CODE,
      repMsg: body?.msg || CAPTCHA_ERROR_MESSAGE
    }
  }
})

/** 公开问卷 Response VO */
export interface SurveyPublicRespVO {
  code: string // 公开短码
  title: string // 问卷标题
  description: string // 问卷说明
  state: number // 收集状态，参见 SurveyPublicStateEnum 枚举
  message: string // 状态提示
  accessMode: number // 访问模式，参见 SurveyAccessModeEnum 枚举
  captcha: boolean // 是否需要滑块验证
  anonymous: boolean // 是否匿名
  style: SurveyStyleConfig // 外观
  surveyId?: number // 问卷编号，仅内部员工问卷返回
}

/** 公开门禁 Request VO */
export interface SurveyPublicGateReqVO {
  code: string // 公开短码
  password?: string // 访问密码
  extKey?: string // 外部凭证
  k?: string // 专属链接凭证码
}

/** 单项名额余量 Response VO */
export interface SurveyPublicQuotaRespVO {
  questionKey: string // 题目标识
  type: number // 名额类型，参见 SurveyOptionQuotaTypeEnum 枚举
  itemKey: string // 名额项标识：选项为选项标识，矩阵为“rowKey:colKey”，预约为“yyyyMMdd:HHmm-HHmm”
  remain: number | null // 余量，关闭余量显示时为空
  full: boolean // 是否已满
  expired: boolean // 预约时段是否已截止
}

/** 填报表单 Response VO */
export interface SurveyFormRespVO {
  surveyId?: number // 问卷编号，仅内部填报返回
  code: string // 公开短码
  version: number // 版本号，提交时传回
  title: string // 问卷标题
  description: string // 问卷说明
  anonymous: boolean // 是否匿名
  schema: SurveySchema // 问卷内容，不含计分规则
  quotas: SurveyPublicQuotaRespVO[] // 名额余量
  serverTime: number // 服务端时间，毫秒时间戳
  maxUploadMb: number // 单文件上传上限，单位 MB
}

/** 名额余量 Response VO */
export interface SurveyFormQuotaRespVO {
  version: number // 线上版本号，与已打开的表单不同时需重新加载
  serverTime: number // 服务端时间，毫秒时间戳
  quotas: SurveyPublicQuotaRespVO[] // 名额余量
}

/** 上传文件 Response VO */
export interface SurveyUploadRespVO {
  name: string // 文件名
  url: string // 文件地址
  size: number // 文件大小，单位字节
}

/** 答卷提交 Request VO */
export interface SurveyPublicSubmitReqVO extends SurveyPublicGateReqVO {
  clientAnswerId: string // 提交标识，重试时保持不变
  version: number // 打开表单时的版本号
  answers: SurveyAnswers // 答案
  channelCode?: string // 渠道码
  ext?: string // 外部透传参数
  duration: number // 作答用时，单位秒
  captchaVerification?: string // 滑块验证凭证
}

/** 测评结果 */
export interface SurveyScoreResultVO {
  total: number // 总分
  min: number // 理论最低分
  max: number // 理论最高分
  levelKey: string | null // 总分等级标识
  levelName: string | null // 总分等级
  levelDescription: string | null // 总分评语
  dimensions: {
    key: string // 维度标识
    name: string // 维度名称
    score: number // 得分
    min: number // 理论最低分
    max: number // 理论最高分
    rate: number | null // 得分率，0 至 100；理论最高分不大于 0 时为空
    levelKey: string | null // 维度等级标识
    levelName: string | null // 维度等级
    levelDescription: string | null // 维度评语
  }[] // 维度得分
}

/** 答卷提交 Response VO */
export interface SurveySubmitRespVO {
  outcome: number // 提交结果，参见 SurveySubmitOutcomeEnum 枚举
  resultType: number | null // 结果页类型，参见 SurveyResultTypeEnum 枚举；重复提交时为空
  message: string | null // 结果提示，重复提交时为空
  redirectUrl?: string // 跳转地址
  votes?: SurveyQuestionStatRespVO[] // 投票结果
  evaluation?: SurveyScoreResultVO // 测评结果
}

/** 公开查询页 Response VO */
export interface SurveyPublicQueryRespVO {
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
export interface SurveyPublicQueryReqVO {
  queryCode: string // 查询码
  password?: string // 查询密码
  conditions: SurveyAnswers // 条件值，键为题目标识
}

/** 公开查询答卷详情 Request VO */
export interface SurveyPublicQueryAnswerReqVO extends SurveyPublicQueryReqVO {
  answerId: number // 答卷编号
}

/** 公开查询答卷 Response VO */
export interface SurveyPublicQueryAnswerRespVO {
  answerId: number // 答卷编号，查询详情与修改时传回
  answers: SurveyAnswers // 答案，只含可见题目
  endTime: Date // 提交时间
  schema: SurveySchema // 答卷所属版本的问卷内容，只含可见题目
}

/** 公开查询答卷详情 Response VO */
export interface SurveyPublicQueryAnswerDetailRespVO extends SurveyPublicQueryAnswerRespVO {
  fields: Record<string, number> // 字段权限，参见 SurveyPublicQueryFieldPermissionEnum 枚举
  quotas: SurveyPublicQuotaRespVO[] // 可修改题目的名额余量
}

/** 公开查询修改答卷 Request VO */
export interface SurveyPublicQueryUpdateReqVO extends SurveyPublicQueryAnswerReqVO {
  answers: SurveyAnswers // 答案，仅含有变化的可改题目，值为 null 时清空
}

/** 查询公开问卷 */
export const getPublicSurvey = async (code: string) => {
  return await publicRequest.get<SurveyPublicRespVO>({
    url: '/survey/public/get',
    params: { code }
  })
}

/** 查询公开填报表单 */
export const getPublicSurveyForm = async (data: SurveyPublicGateReqVO) => {
  return await publicRequest.post<SurveyFormRespVO>({ url: '/survey/public/get-form', data })
}

/** 查询公开填报名额余量 */
export const getPublicSurveyQuota = async (data: SurveyPublicGateReqVO) => {
  return await publicRequest.post<SurveyFormQuotaRespVO>({
    url: '/survey/public/get-quota',
    data
  })
}

/** 上传公开填报文件 */
export const uploadPublicSurveyFile = async (
  gate: SurveyPublicGateReqVO,
  questionKey: string,
  file: File,
  version?: number
) => {
  const data = new FormData()
  Object.entries(gate).forEach(([key, value]) => {
    if (value) {
      data.append(key, value)
    }
  })
  if (version !== undefined) {
    data.append('version', String(version))
  }
  data.append('questionKey', questionKey)
  data.append('file', file)
  return await publicRequest.post<SurveyUploadRespVO>({
    url: '/survey/public/upload',
    data,
    timeout: 120000
  })
}

/** 提交公开答卷 */
export const submitPublicSurvey = async (data: SurveyPublicSubmitReqVO) => {
  return await publicRequest.post<SurveySubmitRespVO>({ url: '/survey/public/submit', data })
}

/** 查询公开查询页 */
export const getPublicSurveyQuery = async (queryCode: string) => {
  return await publicRequest.get<SurveyPublicQueryRespVO>({
    url: '/survey/public/get-query',
    params: { queryCode }
  })
}

/** 按条件查询答卷列表 */
export const getPublicSurveyQueryAnswerList = async (data: SurveyPublicQueryReqVO) => {
  return await publicRequest.post<SurveyPublicQueryAnswerRespVO[]>({
    url: '/survey/public/get-query-answer-list',
    data
  })
}

/** 查询待修改的答卷详情 */
export const getPublicSurveyQueryAnswer = async (data: SurveyPublicQueryAnswerReqVO) => {
  return await publicRequest.post<SurveyPublicQueryAnswerDetailRespVO>({
    url: '/survey/public/get-query-answer',
    data
  })
}

/** 修改查询到的答卷 */
export const updatePublicSurveyQueryAnswer = async (data: SurveyPublicQueryUpdateReqVO) => {
  return await publicRequest.put<boolean>({ url: '/survey/public/update-query-answer', data })
}

let areaTreePromise: Promise<AreaNodeRespVO[]> | undefined // 地区树请求，全部页面共用一次结果

/** 查询地区树，无需登录；结果缓存在内存中，失败后可以重试 */
export const getPublicAreaTree = async () => {
  areaTreePromise ??= publicRequest.get<AreaNodeRespVO[]>({ url: '/system/area/tree' })
  try {
    return await areaTreePromise
  } catch (error) {
    areaTreePromise = undefined
    throw error
  }
}

/** 请求验证码接口；没有统一的错误提示，失败时转为失败响应，由滑块组件展示并允许刷新 */
const postCaptcha = async (url: string, data: any): Promise<CaptchaRespVO> => {
  try {
    return await captchaRequest.post<CaptchaRespVO>({ url, data })
  } catch {
    return {
      repCode: CAPTCHA_ERROR_CODE,
      repMsg: CAPTCHA_ERROR_MESSAGE
    }
  }
}

/** 公开页的验证码请求 */
export const publicCaptchaRequest: CaptchaRequest = {
  getCode: (data) => postCaptcha('/system/captcha/get', data),
  reqCheck: (data) => postCaptcha('/system/captcha/check', data)
}
