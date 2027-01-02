import type {
  SurveyAnswers,
  SurveyFormQuotaRespVO,
  SurveyFormRespVO,
  SurveyOcrRecognizeRespVO,
  SurveyOption,
  SurveyStyleConfig,
  SurveySubmitRespVO,
  SurveyUploadRespVO
} from '@/api/survey/types'
import type { AreaNodeRespVO } from '@/api/system/area'

import { buildShareHeaders, shareRequest } from './request'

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
  wechatOnly?: boolean | null // 是否仅允许在微信内填写
  wechatAuthEnabled?: boolean | null // 是否需要微信授权后填写
  wechatShareTitle?: string | null // 微信分享标题，空表示使用问卷标题
  wechatShareDesc?: string | null // 微信分享描述，空表示使用问卷说明
  wechatShareImage?: string | null // 微信分享图标地址，空表示使用默认图标
}

/** 公开门禁 Request VO；没有门禁时只传公开短码与渠道码 */
export interface SurveyShareGateReqVO {
  code: string // 公开短码
  password?: string // 访问密码
  extKey?: string // 外部凭证
  k?: string // 专属链接凭证码
  channelCode?: string // 渠道码，渠道停用后不能填写
}

/** 分享验证 Response VO */
export interface SurveyShareVerifyRespVO {
  shareToken: string // 访问凭证，只能用于签发时的场景
  expiresIn: number // 有效时长，单位秒，每次使用后重新计算
}

/** 微信授权验证 Request VO */
export interface SurveyShareWechatVerifyReqVO {
  code: string // 公开短码
  channelCode?: string // 渠道码，渠道停用后不能填写
  wechatCode: string // 微信授权码
  wechatState: string // 微信授权的 state
  redirectUri: string // 发起授权时的回调地址
}

/** 微信 JS-SDK 签名 Response VO */
export interface SurveyShareWechatJsapiRespVO {
  appId: string // 微信公众号的 appId
  timestamp: number // 时间戳，单位秒
  nonceStr: string // 随机串
  signature: string // 签名
}

/** 答卷提交 Request VO */
export interface SurveyShareSubmitReqVO {
  channelCode?: string // 渠道码，访问凭证已记录渠道码时以凭证为准
  clientAnswerId: string // 提交标识，重试时保持不变
  version: number // 打开表单时的版本号
  drawnQuestionKeys?: string[] // 打开表单时抽中的题目 Key，没有开启卷内随机抽题时不传
  answers: SurveyAnswers // 答案
  ext?: string // 外部透传参数
  duration: number // 作答用时，单位秒
  autoSubmit?: boolean // 是否为答题限时结束，或切屏达到上限后的自动提交
  switchScreenCount?: number // 作答期间切屏次数，没有开启切屏监测时为 0
  captchaVerification?: string // 滑块验证凭证
  deviceId?: string // 设备标识，浏览器没有携带设备 Cookie 时使用
  smsCodes?: Record<string, string> // 短信验证码，题目 Key → 验证码
}

/** 短信验证码发送 Request VO */
export interface SurveyShareSmsCodeSendReqVO {
  questionKey: string // 手机号题目 Key
  mobile: string // 手机号
}

/** 答卷草稿暂存 Request VO */
export interface SurveyShareDraftSaveReqVO {
  version: number // 打开表单时的版本号
  drawnQuestionKeys?: string[] // 打开表单时抽中的题目 Key，没有开启卷内随机抽题时不传
  answers: SurveyAnswers // 答案，允许未填完
  duration: number // 作答用时，单位秒
  switchScreenCount?: number // 作答期间切屏次数，没有开启切屏监测时为 0
}

/** 选项搜索 Request VO */
export interface SurveyShareOptionSearchReqVO {
  version?: number // 打开表单时的版本号
  questionKey: string // 题目 Key
  keyword?: string // 关键词，匹配选项文案，不区分大小写
  limit?: number // 最多返回的数量，默认 50，最大 100
}

/** 查询公开问卷 */
export const getSurveyShare = async (code: string, channelCode?: string, deviceId?: string) => {
  return await shareRequest.get<SurveyShareRespVO>({
    url: '/survey/share/get',
    params: { code, channelCode, deviceId }
  })
}

/** 验证公开问卷门禁，返回访问凭证；开启微信授权时，需要携带微信授权签发的凭证 */
export const verifySurveyShare = async (data: SurveyShareGateReqVO, wechatToken?: string) => {
  return await shareRequest.post<SurveyShareVerifyRespVO>({
    url: '/survey/share/verify',
    data,
    headers: wechatToken ? buildShareHeaders(wechatToken) : undefined
  })
}

/** 查询微信授权的跳转地址 */
export const getSurveyShareWechatAuthUrl = async (code: string, redirectUri: string) => {
  return await shareRequest.get<string>({
    url: '/survey/share/wechat-auth-url',
    params: { code, redirectUri }
  })
}

/** 验证微信授权，返回的访问凭证只能用于验证公开问卷门禁 */
export const verifySurveyShareWechat = async (data: SurveyShareWechatVerifyReqVO) => {
  return await shareRequest.post<SurveyShareVerifyRespVO>({
    url: '/survey/share/wechat-verify',
    data
  })
}

/** 查询微信 JS-SDK 签名 */
export const getSurveyShareWechatJsapiSignature = async (code: string, url: string) => {
  return await shareRequest.get<SurveyShareWechatJsapiRespVO>({
    url: '/survey/share/wechat-jsapi-signature',
    params: { code, url }
  })
}

/** 查询公开填报表单；设备标识用于匿名填写时确认首次打开的时间 */
export const getSurveyShareForm = async (shareToken: string, deviceId?: string) => {
  return await shareRequest.get<SurveyFormRespVO>({
    url: '/survey/share/get-form',
    params: { deviceId },
    headers: buildShareHeaders(shareToken)
  })
}

/** 查询公开填报名额余量 */
export const getSurveyShareQuota = async (shareToken: string) => {
  return await shareRequest.get<SurveyFormQuotaRespVO>({
    url: '/survey/share/get-quota',
    headers: buildShareHeaders(shareToken)
  })
}

/** 搜索公开填报题目的选项 */
export const searchSurveyShareOptionList = async (
  shareToken: string,
  params: SurveyShareOptionSearchReqVO
) => {
  return await shareRequest.get<SurveyOption[]>({
    url: '/survey/share/option-search',
    params,
    headers: buildShareHeaders(shareToken)
  })
}

/** 上传公开填报文件 */
export const uploadSurveyShareFile = async (
  shareToken: string,
  questionKey: string,
  file: File,
  version?: number
) => {
  const data = new FormData()
  if (version !== undefined) {
    data.append('version', String(version))
  }
  data.append('questionKey', questionKey)
  data.append('file', file)
  return await shareRequest.post<SurveyUploadRespVO>({
    url: '/survey/share/upload',
    data,
    headers: buildShareHeaders(shareToken),
    timeout: 120000
  })
}

/** 识别公开填报的图片，识别场景以题目配置为准 */
export const recognizeSurveyShareOcr = async (
  code: string,
  questionKey: string,
  file: File,
  shareToken: string,
  version?: number
) => {
  const data = new FormData()
  data.append('code', code)
  if (version !== undefined) {
    data.append('version', String(version))
  }
  data.append('questionKey', questionKey)
  data.append('file', file)
  return await shareRequest.post<SurveyOcrRecognizeRespVO>({
    url: '/survey/share/ocr-recognize',
    data,
    headers: buildShareHeaders(shareToken),
    timeout: 120000
  })
}

/** 发送公开填报的短信验证码 */
export const sendSurveyShareSmsCode = async (
  shareToken: string,
  data: SurveyShareSmsCodeSendReqVO
) => {
  return await shareRequest.post<boolean>({
    url: '/survey/share/send-sms-code',
    data,
    headers: buildShareHeaders(shareToken)
  })
}

/** 提交公开答卷 */
export const submitSurveyShare = async (shareToken: string, data: SurveyShareSubmitReqVO) => {
  return await shareRequest.post<SurveySubmitRespVO>({
    url: '/survey/share/submit',
    data,
    headers: buildShareHeaders(shareToken)
  })
}

/** 云端暂存公开答卷草稿，外部白名单或微信授权后支持 */
export const saveSurveyShareDraft = async (shareToken: string, data: SurveyShareDraftSaveReqVO) => {
  return await shareRequest.post<boolean>({
    url: '/survey/share/save-draft',
    data,
    headers: buildShareHeaders(shareToken)
  })
}

/** 删除云端暂存的公开答卷草稿 */
export const deleteSurveyShareDraft = async (shareToken: string) => {
  return await shareRequest.delete<boolean>({
    url: '/survey/share/delete-draft',
    headers: buildShareHeaders(shareToken)
  })
}

/** 查询草稿预览表单 */
export const getSurveySharePreview = async (code: string) => {
  return await shareRequest.get<SurveyFormRespVO>({
    url: '/survey/share/preview',
    params: { code }
  })
}

let areaTreePromise: Promise<AreaNodeRespVO[]> | undefined // 地区树请求，全部页面共用一次结果

/** 查询地区树，无需登录；结果缓存在内存中，失败后可以重试 */
export const getShareAreaTree = async () => {
  areaTreePromise ??= shareRequest.get<AreaNodeRespVO[]>({ url: '/system/area/tree' })
  try {
    return await areaTreePromise
  } catch (error) {
    areaTreePromise = undefined
    throw error
  }
}
