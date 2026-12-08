import request from '@/config/axios'
import type { CrmReceivableRespVO } from '@/api/crm/receivable'

/** CRM 回款计划分页 Request VO */
export interface CrmReceivablePlanPageReqVO extends PageParam {
  customerId?: number // 客户编号
  contractNo?: string // 合同编号
  contractId?: number // 合同编号
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  remindType?: number // 提醒类型
}

/** CRM 回款计划 Response VO */
export interface CrmReceivablePlanRespVO {
  id: number // 编号
  period: number // 期数
  customerId: number // 客户编号
  customerName: string // 客户名字
  contractId: number // 合同编号
  contractNo?: string // 合同编号
  ownerUserId: number // 负责人编号
  ownerUserName?: string // 负责人
  returnTime: Date // 计划回款日期
  returnType?: number // 计划回款方式
  price: number // 计划回款金额
  receivableId?: number // 回款编号
  receivable?: CrmReceivableRespVO // 回款信息
  remindDays: number // 提前几天提醒
  remindTime: Date // 提醒日期
  remark?: string // 备注
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
  creator?: string // 创建人
  creatorName?: string // 创建人名字
}

/** CRM 回款计划新增/修改 Request VO */
export interface CrmReceivablePlanSaveReqVO {
  id?: number // 编号
  customerId?: number // 客户编号
  contractId: number // 合同编号
  ownerUserId: number // 负责人编号
  returnTime: Date // 计划回款日期
  returnType?: number // 回款方式
  price: number // 计划回款金额
  remindDays?: number // 提前几天提醒
  remark?: string // 备注
}

/** 查询回款计划列表 */
export const getReceivablePlanPage = async (params: CrmReceivablePlanPageReqVO) => {
  return await request.get<PageResult<CrmReceivablePlanRespVO[]>>({
    url: `/crm/receivable-plan/page`,
    params
  })
}

/** 查询回款计划列表，基于指定客户 */
export const getReceivablePlanPageByCustomer = async (params: CrmReceivablePlanPageReqVO) => {
  return await request.get<PageResult<CrmReceivablePlanRespVO[]>>({
    url: `/crm/receivable-plan/page-by-customer`,
    params
  })
}

/** 查询回款计划详情 */
export const getReceivablePlan = async (id: number) => {
  return await request.get<CrmReceivablePlanRespVO>({ url: `/crm/receivable-plan/get?id=` + id })
}

/** 查询回款计划下拉数据 */
export const getReceivablePlanSimpleList = async (customerId: number, contractId: number) => {
  return await request.get<CrmReceivablePlanRespVO[]>({
    url: `/crm/receivable-plan/simple-list?customerId=${customerId}&contractId=${contractId}`
  })
}

/** 新增回款计划 */
export const createReceivablePlan = async (data: CrmReceivablePlanSaveReqVO) => {
  return await request.post<number>({ url: `/crm/receivable-plan/create`, data })
}

/** 修改回款计划 */
export const updateReceivablePlan = async (data: CrmReceivablePlanSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/receivable-plan/update`, data })
}

/** 删除回款计划 */
export const deleteReceivablePlan = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/receivable-plan/delete?id=` + id })
}

/** 导出回款计划 Excel */
export const exportReceivablePlan = async (params: CrmReceivablePlanPageReqVO) => {
  return await request.download<Blob>({ url: `/crm/receivable-plan/export-excel`, params })
}

/** 获得待回款提醒数量 */
export const getReceivablePlanRemindCount = async () => {
  return await request.get<number>({ url: '/crm/receivable-plan/remind-count' })
}
