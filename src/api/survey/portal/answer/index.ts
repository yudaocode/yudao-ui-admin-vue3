import type {
  SurveyAnswers,
  SurveyFormQuotaRespVO,
  SurveyFormRespVO,
  SurveyOcrRecognizeRespVO,
  SurveyOption,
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
  drawnQuestionKeys?: string[] // 打开表单时抽中的题目 Key，没有开启卷内随机抽题时不传
  answers: SurveyAnswers // 答案
  ext?: string // 外部透传参数
  duration: number // 作答用时，单位秒
  autoSubmit?: boolean // 是否为答题限时结束，或切屏达到上限后的自动提交
  switchScreenCount?: number // 作答期间切屏次数，没有开启切屏监测时为 0
  smsCodes?: Record<string, string> // 短信验证码，题目 Key → 验证码
}

/** 短信验证码发送 Request VO */
export interface SurveyPortalSmsCodeSendReqVO {
  surveyId: number // 问卷编号
  questionKey: string // 手机号题目 Key
  mobile: string // 手机号
}

/** 可选成员 Response VO */
export interface SurveyUserSimpleRespVO {
  id: number // 用户编号
  nickname: string // 用户昵称
  deptId: number | null // 部门编号，没有部门时为空
  deptName: string | null // 部门名称，没有部门时为空
}

/** 可选部门 Response VO */
export interface SurveyDeptSimpleRespVO {
  id: number // 部门编号
  name: string // 部门名称
  parentId: number // 上级部门编号
}

/** 我的问卷草稿暂存 Request VO */
export interface SurveyPortalDraftSaveReqVO {
  surveyId: number // 问卷编号
  version: number // 打开表单时的版本号
  drawnQuestionKeys?: string[] // 打开表单时抽中的题目 Key，没有开启卷内随机抽题时不传
  answers: SurveyAnswers // 答案，允许未填完
  duration: number // 作答用时，单位秒
  switchScreenCount?: number // 作答期间切屏次数，没有开启切屏监测时为 0
}

/** 选项搜索 Request VO */
export interface SurveyPortalOptionSearchReqVO {
  surveyId: number // 问卷编号
  version?: number // 打开表单时的版本号
  questionKey: string // 题目 Key
  keyword?: string // 关键词，匹配选项文案，不区分大小写
  limit?: number // 最多返回的数量，默认 50，最大 100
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
  auditStatus: number // 审核状态，参见 SurveyAnswerAuditStatusEnum 枚举
  reviewRemark: string | null // 审核意见，没有审核结论时为空
  checkInCode: string | null // 签到核销码，没有开启签到核销、答卷不是有效状态，或待审核、审核不通过时为空
  checkInTime: Date | null // 核销时间，未核销时为空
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

/** 搜索内部填报题目的选项 */
export const searchPortalAnswerOptionList = async (params: SurveyPortalOptionSearchReqVO) => {
  return await request.get<SurveyOption[]>({
    url: '/survey/portal/answer/option-search',
    params
  })
}

/** 查询成员题的可选成员 */
export const getPortalAnswerUserSimpleList = async () => {
  return await request.get<SurveyUserSimpleRespVO[]>({
    url: '/survey/portal/answer/user-simple-list'
  })
}

/** 查询部门题的可选部门 */
export const getPortalAnswerDeptSimpleList = async () => {
  return await request.get<SurveyDeptSimpleRespVO[]>({
    url: '/survey/portal/answer/dept-simple-list'
  })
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
  return await request.post<SurveyUploadRespVO>({
    url: '/survey/portal/answer/upload',
    data,
    headersType: 'multipart/form-data',
    timeout: 120000
  })
}

/** 识别内部填报的图片，识别场景以题目配置为准 */
export const recognizeSurveyPortalOcr = async (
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
  return await request.post<SurveyOcrRecognizeRespVO>({
    url: '/survey/portal/answer/ocr-recognize',
    data,
    headersType: 'multipart/form-data',
    timeout: 120000
  })
}

/** 发送内部填报的短信验证码 */
export const sendPortalAnswerSmsCode = async (data: SurveyPortalSmsCodeSendReqVO) => {
  return await request.post<boolean>({ url: '/survey/portal/answer/send-sms-code', data })
}

/** 提交内部答卷；失败原因由页面展示 */
export const submitPortalAnswer = async (data: SurveyPortalSubmitReqVO) => {
  return await request.post<SurveySubmitRespVO>({
    url: '/survey/portal/answer/submit',
    data,
    silent: true
  })
}

/** 云端暂存内部问卷草稿 */
export const savePortalAnswerDraft = async (data: SurveyPortalDraftSaveReqVO) => {
  return await request.post<boolean>({ url: '/survey/portal/answer/save-draft', data })
}

/** 删除云端暂存的内部问卷草稿 */
export const deletePortalAnswerDraft = async (surveyId: number) => {
  return await request.delete<boolean>({
    url: '/survey/portal/answer/delete-draft',
    params: { surveyId }
  })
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
