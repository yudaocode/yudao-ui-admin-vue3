import request from '@/config/axios'
import type { CrmContractRespVO } from '@/api/crm/contract'

/** CRM 回款分页 Request VO */
export interface CrmReceivablePageReqVO extends PageParam {
  no?: string // 回款编号
  planId?: number // 回款计划编号
  customerId?: number // 客户编号
  contractId?: number // 合同编号
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  auditStatus?: number // 审批状态，参见 CrmAuditStatusEnum 枚举
}

/** CRM 回款 Response VO */
export interface CrmReceivableRespVO {
  id: number // 编号
  no?: string // 回款编号
  planId?: number // 回款计划编号
  returnType?: number // 回款方式
  price: number // 回款金额
  returnTime: Date // 计划回款日期
  customerId: number // 客户编号
  customerName: string // 客户名字
  contractId: number // 合同编号
  contract?: CrmContractRespVO // 合同信息
  ownerUserId?: number // 负责人的用户编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  processInstanceId?: string // 工作流编号
  auditStatus: number // 审批状态
  remark?: string // 备注
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
  creator?: string // 创建人
  creatorName?: string // 创建人名字
}

/** CRM 回款新增/修改 Request VO */
export interface CrmReceivableSaveReqVO {
  id?: number // 编号
  ownerUserId: number // 负责人编号
  customerId?: number // 客户编号
  contractId: number // 合同编号
  planId?: number // 回款计划编号
  returnType?: number // 回款方式，参见 CrmReceivableReturnTypeEnum 枚举
  price: number // 回款金额
  returnTime: Date // 回款日期
  remark?: string // 备注
}

/** 查询回款列表 */
export const getReceivablePage = async (params: CrmReceivablePageReqVO) => {
  return await request.get<PageResult<CrmReceivableRespVO[]>>({
    url: `/crm/receivable/page`,
    params
  })
}

/** 查询回款列表，基于指定客户 */
export const getReceivablePageByCustomer = async (params: CrmReceivablePageReqVO) => {
  return await request.get<PageResult<CrmReceivableRespVO[]>>({
    url: `/crm/receivable/page-by-customer`,
    params
  })
}

/** 查询回款详情 */
export const getReceivable = async (id: number) => {
  return await request.get<CrmReceivableRespVO>({ url: `/crm/receivable/get?id=` + id })
}

/** 新增回款 */
export const createReceivable = async (data: CrmReceivableSaveReqVO) => {
  return await request.post<number>({ url: `/crm/receivable/create`, data })
}

/** 修改回款 */
export const updateReceivable = async (data: CrmReceivableSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/receivable/update`, data })
}

/** 删除回款 */
export const deleteReceivable = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/receivable/delete?id=` + id })
}

/** 导出回款 Excel */
export const exportReceivable = async (params: CrmReceivablePageReqVO) => {
  return await request.download<Blob>({ url: `/crm/receivable/export-excel`, params })
}

/** 提交审核 */
export const submitReceivable = async (id: number) => {
  return await request.put<boolean>({ url: `/crm/receivable/submit?id=${id}` })
}

/** 获得待审核回款数量 */
export const getAuditReceivableCount = async () => {
  return await request.get<number>({ url: '/crm/receivable/audit-count' })
}
