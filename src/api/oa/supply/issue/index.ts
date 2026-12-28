import request from '@/config/axios'

/** 用品领用发放 Response VO */
export interface OaSupplyIssueRespVO {
  id?: number // 明细编号
  applyId?: number // 申请编号
  itemId?: number // 用品编号
  itemName?: string // 物品名称
  model?: string // 规格型号
  unit?: string // 计量单位
  manageType?: number // 管理类型，字典 oa_supply_manage_type
  applyQuantity?: number // 申请数量
  issuedQuantity?: number // 实发数量
  returnedQuantity?: number // 已归还数量
  status?: number // 状态，字典 oa_supply_item_status
  issueUserId?: number // 发放人编号
  issueUserName?: string // 发放人
  issueTime?: Date // 发放时间
  issueRemark?: string // 发放备注
  returnRemark?: string // 归还备注
  no?: string // 申请单号
  creatorName?: string // 申请人
  deptName?: string // 申请部门
  useType?: number // 使用类型，字典 oa_supply_use_type
  createTime?: Date // 申请时间
}

/** 用品发放 Request VO */
export interface OaSupplyIssueReqVO {
  id: number // 明细编号
  issuedQuantity: number // 实发数量
  issueRemark?: string // 发放备注
}

/** 用品归还 Request VO */
export interface OaSupplyReturnReqVO {
  id: number // 明细编号
  quantity: number // 本次归还数量
  returnRemark?: string // 归还备注
}

/** 领用发放分页 Request VO */
export interface OaSupplyIssuePageReqVO extends PageParam {
  itemName?: string // 物品名称
  creatorName?: string // 申请人
  manageType?: number // 管理类型
  useType?: number // 使用类型
  status?: number // 明细状态
  createTime?: string[] // 申请时间
}

/** 查询领用发放分页 */
export const getSupplyApplyItemPage = (params: OaSupplyIssuePageReqVO) => {
  return request.get<PageResult<OaSupplyIssueRespVO>>({ url: '/oa/supply-issue/page', params })
}

/** 发放用品 */
export const issueSupplyApplyItem = (data: OaSupplyIssueReqVO) => {
  return request.put<boolean>({ url: '/oa/supply-issue/issue', data })
}

/** 确认归还用品 */
export const returnSupplyApplyItem = (data: OaSupplyReturnReqVO) => {
  return request.put<boolean>({ url: '/oa/supply-issue/return', data })
}
