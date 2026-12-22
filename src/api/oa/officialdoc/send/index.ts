import request from '@/config/axios'

/** 公文发文 Response VO */
export interface OaOfficialDocSendRespVO {
  id?: number // 编号
  templateId?: number // 套红模板编号
  title?: string // 公文标题
  noPrefix?: string // 字号
  year?: number // 年份
  sequence?: number // 第几号文
  secrecyLevel?: number // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number // 紧急程度，字典 oa_official_doc_urgency_level
  disclosureType?: number // 公开类别，字典 oa_official_doc_public_category
  issueTime?: Date | string // 发文日期
  sendDeptId?: number // 发文部门编号
  mainDeptIds?: number[] // 主送部门编号列表
  copyDeptIds?: number[] // 抄送部门编号列表
  content?: string // 公文正文
  fileUrls?: string[] // 附件地址列表
  formalFileUrl?: string // 正式公文地址
  remark?: string // 附注
  no?: string // 单据编号
  documentNo?: string // 公文文号
  signerUserId?: number // 签发人编号
  signerName?: string // 签发人
  sendDeptName?: string // 发文部门
  mainDeptNames?: string[] // 主送部门
  copyDeptNames?: string[] // 抄送部门
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  creator?: string // 创建人编号
  createTime?: Date // 创建时间
}

/** 公文发文新增/修改 Request VO */
export interface OaOfficialDocSendSaveReqVO {
  id?: number // 编号
  templateId?: number // 套红模板编号
  title?: string // 公文标题
  noPrefix?: string // 字号
  year?: number // 年份
  sequence?: number // 第几号文
  secrecyLevel?: number // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number // 紧急程度，字典 oa_official_doc_urgency_level
  disclosureType?: number // 公开类别，字典 oa_official_doc_public_category
  issueTime?: Date | string // 发文日期
  sendDeptId?: number // 发文部门编号
  mainDeptIds?: number[] // 主送部门编号列表
  copyDeptIds?: number[] // 抄送部门编号列表
  content?: string // 公文正文
  fileUrls?: string[] // 附件地址列表
  formalFileUrl?: string // 正式公文地址
  remark?: string // 附注
}

/** 公文发文分页 Request VO */
export interface OaOfficialDocSendPageReqVO extends PageParam {
  title?: string // 公文标题
  documentNo?: string // 发文字号
  status?: number // 流程状态
}

/** 查询公文发文分页 */
export const getOfficialDocSendPage = (params: OaOfficialDocSendPageReqVO) => {
  return request.get<PageResult<OaOfficialDocSendRespVO>>({
    url: '/oa/officialdoc-send/page',
    params
  })
}

/** 查询公文发文 */
export const getOfficialDocSend = (id: number) => {
  return request.get<OaOfficialDocSendRespVO>({ url: '/oa/officialdoc-send/get', params: { id } })
}

/** 新增公文发文 */
export const createOfficialDocSend = (data: OaOfficialDocSendSaveReqVO) => {
  return request.post<number>({ url: '/oa/officialdoc-send/create', data })
}

/** 更新公文发文 */
export const updateOfficialDocSend = (data: OaOfficialDocSendSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/officialdoc-send/update', data })
}

/** 删除公文发文 */
export const deleteOfficialDocSend = (id: number) => {
  return request.delete<boolean>({ url: '/oa/officialdoc-send/delete', params: { id } })
}

/** 提交公文发文 */
export const submitOfficialDocSend = (id: number) => {
  return request.post<boolean>({ url: '/oa/officialdoc-send/submit', params: { id } })
}

/** 撤销公文发文 */
export const cancelOfficialDocSend = (id: number) => {
  return request.put<boolean>({ url: '/oa/officialdoc-send/cancel', params: { id } })
}
