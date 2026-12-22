import request from '@/config/axios'

/** 公文收文 Response VO */
export interface OaOfficialDocReceiveRespVO {
  id?: number // 编号
  sendId?: number // 来源发文编号
  sendDeptName?: string // 发文部门
  issueTime?: Date // 发文日期
  signerName?: string // 签发人
  disclosureType?: number // 公开类别，字典 oa_official_doc_public_category
  receiveType?: number // 收文类型，字典 oa_official_doc_receive_type
  receiveTime?: Date | string // 收文时间
  receiveDeptId?: number // 收文部门编号
  handlerUserId?: number // 主办人用户编号
  instruction?: string // 领导批示
  result?: string // 办理结果
  deadlineTime?: Date | string // 办理期限
  summary?: string // 内容摘要
  remark?: string // 备注
  fileUrls?: string[] // 附件地址列表
  no?: string // 单据编号
  title?: string // 公文标题
  documentNo?: string // 来文字号
  secrecyLevel?: number // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number // 紧急程度，字典 oa_official_doc_urgency_level
  formalFileUrl?: string // 正式公文地址
  receiveDeptName?: string // 收文部门
  handlerName?: string // 主办人
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  handleStatus?: number // 办理状态，字典 oa_official_doc_handle_status
  processInstanceId?: string // 流程实例编号
  creator?: string // 创建人编号，自动投递的收文签收前为空
  createTime?: Date // 创建时间
}

/** 公文收文新增/修改 Request VO */
export interface OaOfficialDocReceiveSaveReqVO {
  id?: number // 编号
  receiveType?: number // 收文类型，参见 OaOfficialDocReceiveTypeEnum 枚举
  receiveTime?: Date | string // 收文时间
  receiveDeptId?: number // 收文部门编号
  handlerUserId?: number // 主办人用户编号
  instruction?: string // 领导批示
  result?: string // 办理结果
  deadlineTime?: Date | string // 办理期限
  summary?: string // 内容摘要
  remark?: string // 备注
  fileUrls?: string[] // 附件地址列表
  title?: string // 公文标题
  documentNo?: string // 来文字号
  secrecyLevel?: number // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number // 紧急程度，字典 oa_official_doc_urgency_level
  formalFileUrl?: string // 正式公文地址
}

/** 公文收文分页 Request VO */
export interface OaOfficialDocReceivePageReqVO extends PageParam {
  title?: string // 公文标题
  documentNo?: string // 来文字号
  status?: number // 流程状态
}

/** 查询公文收文分页 */
export const getOfficialDocReceivePage = (params: OaOfficialDocReceivePageReqVO) => {
  return request.get<PageResult<OaOfficialDocReceiveRespVO>>({
    url: '/oa/officialdoc-receive/page',
    params
  })
}

/** 查询公文收文 */
export const getOfficialDocReceive = (id: number) => {
  return request.get<OaOfficialDocReceiveRespVO>({
    url: '/oa/officialdoc-receive/get',
    params: { id }
  })
}

/** 新增公文收文 */
export const createOfficialDocReceive = (data: OaOfficialDocReceiveSaveReqVO) => {
  return request.post<number>({ url: '/oa/officialdoc-receive/create', data })
}

/** 更新公文收文 */
export const updateOfficialDocReceive = (data: OaOfficialDocReceiveSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/officialdoc-receive/update', data })
}

/** 删除公文收文 */
export const deleteOfficialDocReceive = (id: number) => {
  return request.delete<boolean>({ url: '/oa/officialdoc-receive/delete', params: { id } })
}

/** 提交公文收文 */
export const submitOfficialDocReceive = (id: number) => {
  return request.post<boolean>({ url: '/oa/officialdoc-receive/submit', params: { id } })
}

/** 撤销公文收文 */
export const cancelOfficialDocReceive = (id: number) => {
  return request.put<boolean>({ url: '/oa/officialdoc-receive/cancel', params: { id } })
}

/** 签收公文收文 */
export const claimOfficialDocReceive = (id: number) => {
  return request.put<boolean>({ url: '/oa/officialdoc-receive/claim', params: { id } })
}
