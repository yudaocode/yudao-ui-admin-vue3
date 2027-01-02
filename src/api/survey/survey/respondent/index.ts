import request from '@/config/axios'

/** 填报对象分页 Request VO */
export interface SurveyRespondentPageReqVO extends PageParam {
  surveyId: number // 问卷编号
  type: number // 对象类型，参见 SurveyRespondentTypeEnum 枚举
  fillStatus?: number // 填写状态，参见 SurveyRespondentFillStatusEnum 枚举；匿名问卷不能筛选
  keyword?: string // 关键字，匹配姓名、凭证或邮箱
}

/** 填报对象 Response VO */
export interface SurveyRespondentRespVO {
  id: number // 对象编号
  type: number // 对象类型，参见 SurveyRespondentTypeEnum 枚举
  source: number // 来源，参见 SurveyRespondentSourceEnum 枚举
  userId: number | null // 员工用户编号
  nickname: string | null // 员工昵称
  deptName: string | null // 员工部门
  extKeyMask: string | null // 外部凭证掩码
  extName: string | null // 外部姓名
  extEmail: string | null // 外部邮箱
  fillStatus?: number | null // 填写状态，参见 SurveyRespondentFillStatusEnum 枚举；匿名问卷为空
  submitCount?: number | null // 已提交次数，匿名问卷为空
  visitedTime?: Date | null // 首次访问表单时间，匿名问卷为空
  lastSubmitTime?: Date | null // 最后提交时间，匿名问卷为空
}

/** 内部填报对象批量创建 Request VO；用户、部门、岗位、角色至少选择一项 */
export interface SurveyRespondentCreateUserListReqVO {
  surveyId: number // 问卷编号
  userIds: number[] // 用户编号数组
  deptIds: number[] // 部门编号数组，包含下级部门
  postIds: number[] // 岗位编号数组
  roleIds: number[] // 角色编号数组
}

/** 外部填报对象创建/修改 Request VO */
export interface SurveyRespondentExternalSaveReqVO {
  id?: number // 对象编号
  surveyId: number // 问卷编号
  extKey?: string // 外部凭证，新增时留空由后端生成，修改时留空表示不变
  extName?: string // 外部姓名
  extEmail?: string // 外部邮箱
}

/** 外部填报对象导入 Response VO */
export interface SurveyRespondentImportRespVO {
  createCount: number // 新增数
  updateCount: number // 更新数
  skipCount: number // 跳过数
  failures: {
    row: number // 行号
    message: string // 失败原因
  }[] // 失败明细
}

/** 未填统计 Response VO */
export interface SurveyRespondentUnfilledCountRespVO {
  respondentCount: number // 应填人数
  filledCount: number // 已填人数
  unfilledCount: number // 未填人数
  noMailCount: number // 未填人员中没有邮箱的人数
  anonymous: boolean // 是否匿名
}

/** 问卷邮件邀请发送 Request VO */
export interface SurveyMailInviteSendReqVO {
  surveyId: number // 问卷编号
  range: string // 收件范围：INTERNAL_UNFILLED 内部未填，WHITELIST_UNFILLED 白名单未填，MANUAL 手工填写
  mails?: string[] // 邮箱列表，手工填写时必填
}

/** 提交与跳过数量 Response VO */
export interface SurveySendResultRespVO {
  submitted: number // 已提交数
  skipped: number // 跳过数
}

/** 查询填报对象分页 */
export const getSurveyRespondentPage = async (params: SurveyRespondentPageReqVO) => {
  return await request.get<PageResult<SurveyRespondentRespVO>>({
    url: '/survey/respondent/page',
    params
  })
}

/** 批量新增内部填报对象 */
export const createSurveyRespondentUserList = async (data: SurveyRespondentCreateUserListReqVO) => {
  return await request.post<number>({ url: '/survey/respondent/create-user-list', data })
}

/** 新增外部填报对象 */
export const createSurveyRespondentExternal = async (data: SurveyRespondentExternalSaveReqVO) => {
  return await request.post<number>({
    url: '/survey/respondent/create-external',
    data,
    silent: true
  })
}

/** 更新外部填报对象 */
export const updateSurveyRespondentExternal = async (data: SurveyRespondentExternalSaveReqVO) => {
  return await request.put<boolean>({
    url: '/survey/respondent/update-external',
    data,
    silent: true
  })
}

/** 批量删除填报对象 */
export const deleteSurveyRespondentList = async (surveyId: number, ids: number[]) => {
  return await request.delete<boolean>({
    url: '/survey/respondent/delete-list',
    params: { surveyId, ids: ids.join(',') }
  })
}

/** 下载外部填报对象导入模板 */
export const getSurveyRespondentImportTemplate = async (surveyId: number) => {
  return await request.download<Blob>({
    url: '/survey/respondent/get-import-template',
    params: { surveyId }
  })
}

/** 导入外部填报对象 */
export const importSurveyRespondent = async (
  surveyId: number,
  file: File,
  updateSupport: boolean
) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  data.append('updateSupport', String(updateSupport))
  data.append('file', file)
  const res = await request.upload<IResponse<SurveyRespondentImportRespVO>>({
    url: '/survey/respondent/import',
    data
  })
  return res.data
}

/** 导出填报对象 Excel */
export const exportSurveyRespondent = async (params: SurveyRespondentPageReqVO) => {
  return await request.download<Blob>({ url: '/survey/respondent/export-excel', params })
}

/** 查询未填统计 */
export const getSurveyRespondentUnfilledCount = async (surveyId: number) => {
  return await request.get<SurveyRespondentUnfilledCountRespVO>({
    url: '/survey/respondent/get-unfilled-count',
    params: { surveyId }
  })
}

/** 催填未填员工 */
export const remindSurveyRespondentUnfilled = async (surveyId: number, channels: string[]) => {
  return await request.post<SurveySendResultRespVO>({
    url: '/survey/respondent/remind-unfilled',
    data: { surveyId, channels }
  })
}

/** 发送问卷邮件邀请 */
export const sendSurveyMailInvite = async (data: SurveyMailInviteSendReqVO) => {
  return await request.post<SurveySendResultRespVO>({
    url: '/survey/respondent/send-mail-invite',
    data
  })
}
