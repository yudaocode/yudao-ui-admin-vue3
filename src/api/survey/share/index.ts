import type {
  SurveyAnswers,
  SurveyFormQuotaRespVO,
  SurveyFormRespVO,
  SurveyStyleConfig,
  SurveySubmitRespVO,
  SurveyUploadRespVO
} from '@/api/survey/types'
import type { AreaNodeRespVO } from '@/api/system/area'

import request from '@/config/axios'

/** 公开接口的请求选项：不携带登录令牌与租户，错误由页面提示 */
export const SHARE_REQUEST_CONFIG = {
  headers: { isToken: false, isTenant: false },
  silent: true
}

/** 公开问卷 Response VO */
export interface SurveyShareRespVO {
  code: string // 公开短码
  title: string // 问卷标题
  description: string // 问卷说明
  state: number // 收集状态，参见 SurveyCollectStateEnum 枚举
  message: string // 状态提示
  accessMode: number // 访问模式，参见 SurveyAccessModeEnum 枚举
  captcha: boolean // 是否需要滑块验证
  deviceLimited?: boolean // 当前设备是否已达到填写次数上限
  anonymous: boolean // 是否匿名
  style: SurveyStyleConfig // 外观
  surveyId?: number // 问卷编号，仅内部员工问卷返回
}

/** 公开门禁 Request VO */
export interface SurveyShareGateReqVO {
  code: string // 公开短码
  password?: string // 访问密码
  extKey?: string // 外部凭证
  k?: string // 专属链接凭证码
  channelCode?: string // 渠道码，渠道停用后不能填写
}

/** 答卷提交 Request VO */
export interface SurveyShareSubmitReqVO extends SurveyShareGateReqVO {
  clientAnswerId: string // 提交标识，重试时保持不变
  version: number // 打开表单时的版本号
  answers: SurveyAnswers // 答案
  ext?: string // 外部透传参数
  duration: number // 作答用时，单位秒
  autoSubmit?: boolean // 是否为答题限时结束后的自动提交
  captchaVerification?: string // 滑块验证凭证
  deviceId?: string // 设备标识，浏览器没有携带设备 Cookie 时使用
  smsCodes?: Record<string, string> // 短信验证码，题目 Key → 验证码
}

/** 短信验证码发送 Request VO */
export interface SurveyShareSmsCodeSendReqVO extends SurveyShareGateReqVO {
  questionKey: string // 手机号题目 Key
  mobile: string // 手机号
}

/** 答卷草稿暂存 Request VO */
export interface SurveyShareDraftSaveReqVO extends SurveyShareGateReqVO {
  version: number // 打开表单时的版本号
  answers: SurveyAnswers // 答案，允许未填完
  duration: number // 作答用时，单位秒
}

/** 查询公开问卷 */
export const getSurveyShare = async (code: string, channelCode?: string, deviceId?: string) => {
  return await request.get<SurveyShareRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/get',
    params: { code, channelCode, deviceId }
  })
}

/** 查询公开填报表单 */
export const getSurveyShareForm = async (data: SurveyShareGateReqVO) => {
  return await request.post<SurveyFormRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/get-form',
    data
  })
}

/** 查询公开填报名额余量 */
export const getSurveyShareQuota = async (data: SurveyShareGateReqVO) => {
  return await request.post<SurveyFormQuotaRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/get-quota',
    data
  })
}

/** 上传公开填报文件 */
export const uploadSurveyShareFile = async (
  gate: SurveyShareGateReqVO,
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
  return await request.post<SurveyUploadRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/upload',
    data,
    headersType: 'multipart/form-data',
    timeout: 120000
  })
}

/** 发送公开填报的短信验证码 */
export const sendSurveyShareSmsCode = async (data: SurveyShareSmsCodeSendReqVO) => {
  return await request.post<boolean>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/send-sms-code',
    data
  })
}

/** 提交公开答卷 */
export const submitSurveyShare = async (data: SurveyShareSubmitReqVO) => {
  return await request.post<SurveySubmitRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/submit',
    data
  })
}

/** 云端暂存公开答卷草稿，仅外部白名单支持 */
export const saveSurveyShareDraft = async (data: SurveyShareDraftSaveReqVO) => {
  return await request.post<boolean>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/save-draft',
    data
  })
}

/** 删除云端暂存的公开答卷草稿 */
export const deleteSurveyShareDraft = async (data: SurveyShareGateReqVO) => {
  return await request.post<boolean>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/delete-draft',
    data
  })
}

/** 查询草稿预览表单 */
export const getSurveySharePreview = async (token: string) => {
  return await request.get<SurveyFormRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/preview',
    params: { token }
  })
}

let areaTreePromise: Promise<AreaNodeRespVO[]> | undefined // 地区树请求，全部页面共用一次结果

/** 查询地区树，无需登录；结果缓存在内存中，失败后可以重试 */
export const getShareAreaTree = async () => {
  areaTreePromise ??= request.get<AreaNodeRespVO[]>({
    ...SHARE_REQUEST_CONFIG,
    url: '/system/area/tree'
  })
  try {
    return await areaTreePromise
  } catch (error) {
    areaTreePromise = undefined
    throw error
  }
}
