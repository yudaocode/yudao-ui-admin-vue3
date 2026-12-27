import request from '@/config/axios'

/** 填报对象分页 Request VO */
export interface SurveyTargetPageReqVO extends PageParam {
  surveyId: number // 问卷编号
  targetType: number // 对象类型，参见 SurveyTargetTypeEnum 枚举
  filled?: boolean // 是否已填，匿名问卷或无数据权限时不能筛选
  keyword?: string // 关键字，匹配姓名、凭证或邮箱
}

/** 填报对象 Response VO */
export interface SurveyTargetRespVO {
  id: number // 对象编号
  targetType: number // 对象类型，参见 SurveyTargetTypeEnum 枚举
  source: number // 来源，参见 SurveyTargetSourceEnum 枚举
  userId: number | null // 员工用户编号
  nickname: string | null // 员工昵称
  deptName: string | null // 员工部门
  extKeyMask: string | null // 外部凭证掩码
  extName: string | null // 外部姓名
  extEmail: string | null // 外部邮箱
  submitCount?: number | null // 已提交次数，匿名问卷或无数据权限时为空
  lastSubmitTime?: Date | null // 最后提交时间，匿名问卷或无数据权限时为空
}

/** 内部填报对象批量创建 Request VO */
export interface SurveyTargetCreateUserListReqVO {
  surveyId: number // 问卷编号
  userIds: number[] // 用户编号数组
  deptIds: number[] // 部门编号数组
  postIds: number[] // 岗位编号数组
}

/** 外部填报对象创建/修改 Request VO */
export interface SurveyTargetExternalSaveReqVO {
  id?: number // 对象编号
  surveyId: number // 问卷编号
  extKey?: string // 外部凭证，新增时留空由后端生成，修改时留空表示不变
  extName?: string // 外部姓名
  extEmail?: string // 外部邮箱
}

/** 外部填报对象导入 Response VO */
export interface SurveyTargetImportRespVO {
  createCount: number // 新增数
  updateCount: number // 更新数
  skipCount: number // 跳过数
  failures: {
    row: number // 行号
    message: string // 失败原因
  }[] // 失败明细
}

/** 未填统计 Response VO */
export interface SurveyTargetUnfilledCountRespVO {
  targetCount: number // 应填人数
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
export const getSurveyTargetPage = async (params: SurveyTargetPageReqVO) => {
  return await request.get<PageResult<SurveyTargetRespVO>>({ url: '/survey/target/page', params })
}

/** 批量新增内部填报对象 */
export const createSurveyTargetUserList = async (data: SurveyTargetCreateUserListReqVO) => {
  return await request.post<number>({ url: '/survey/target/create-user-list', data })
}

/** 新增外部填报对象 */
export const createSurveyTargetExternal = async (data: SurveyTargetExternalSaveReqVO) => {
  return await request.post<number>({ url: '/survey/target/create-external', data, silent: true })
}

/** 更新外部填报对象 */
export const updateSurveyTargetExternal = async (data: SurveyTargetExternalSaveReqVO) => {
  return await request.put<boolean>({ url: '/survey/target/update-external', data, silent: true })
}

/** 批量删除填报对象 */
export const deleteSurveyTargetList = async (surveyId: number, ids: number[]) => {
  return await request.delete<boolean>({
    url: '/survey/target/delete-list',
    params: { surveyId, ids: ids.join(',') }
  })
}

/** 下载外部填报对象导入模板 */
export const getSurveyTargetImportTemplate = async (surveyId: number) => {
  return await request.download<Blob>({
    url: '/survey/target/get-import-template',
    params: { surveyId }
  })
}

/** 导入外部填报对象 */
export const importSurveyTarget = async (surveyId: number, file: File, updateSupport: boolean) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  data.append('updateSupport', String(updateSupport))
  data.append('file', file)
  const res = await request.upload<IResponse<SurveyTargetImportRespVO>>({
    url: '/survey/target/import',
    data
  })
  return res.data
}

/** 导出填报对象 Excel */
export const exportSurveyTarget = async (params: SurveyTargetPageReqVO) => {
  return await request.download<Blob>({ url: '/survey/target/export-excel', params })
}

/** 查询未填统计 */
export const getSurveyTargetUnfilledCount = async (surveyId: number) => {
  return await request.get<SurveyTargetUnfilledCountRespVO>({
    url: '/survey/target/get-unfilled-count',
    params: { surveyId }
  })
}

/** 催填未填员工 */
export const remindSurveyTargetUnfilled = async (surveyId: number, channels: string[]) => {
  return await request.post<SurveySendResultRespVO>({
    url: '/survey/target/remind-unfilled',
    data: { surveyId, channels }
  })
}

/** 发送问卷邮件邀请 */
export const sendSurveyMailInvite = async (data: SurveyMailInviteSendReqVO) => {
  return await request.post<SurveySendResultRespVO>({
    url: '/survey/target/send-mail-invite',
    data
  })
}
