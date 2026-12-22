import type { OaSupplyIssueRespVO } from '../issue'
import request from '@/config/axios'

/** 用品领用申请 Response VO */
export interface OaSupplyApplyRespVO {
  id?: number // 编号
  applyTime?: Date | string // 领用日期
  useType?: number // 使用类型，字典 oa_supply_use_type
  pickupMethod?: number // 领取方式，字典 oa_supply_pickup_method
  reason?: string // 申请事由
  fileUrls: string[] // 附件地址列表
  remark?: string // 备注
  no?: string // 申请单号
  creator?: string // 申请人编号
  creatorName?: string // 申请人
  deptId?: number // 申请部门编号
  deptName?: string // 申请部门
  status?: number // 单据状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  createTime?: Date // 创建时间
  items?: OaSupplyIssueRespVO[] // 领用明细
}

/** 用品领用申请新增/修改 Request VO */
export interface OaSupplyApplySaveReqVO {
  id?: number // 编号
  applyTime?: Date | string // 领用日期
  useType?: number // 使用类型，参见 OaSupplyUseTypeEnum 枚举
  pickupMethod?: number // 领取方式，字典 oa_supply_pickup_method
  reason?: string // 申请事由
  fileUrls: string[] // 附件地址列表
  remark?: string // 备注
  items?: {
    itemId: number // 办公用品编号
    applyQuantity: number // 领用数量
  }[] // 领用明细
}

/** 用品领用申请分页 Request VO */
export interface OaSupplyApplyPageReqVO extends PageParam {
  no?: string // 申请单号
  status?: number // 单据状态
  deptId?: number // 申请部门编号
  createTime?: string[] // 创建时间
}

/** 查询本人领用申请分页 */
export const getSupplyApplyPage = (params: OaSupplyApplyPageReqVO) => {
  return request.get<PageResult<OaSupplyApplyRespVO>>({ url: '/oa/supply-apply/page', params })
}

/** 查询领用申请详情 */
export const getSupplyApply = (id: number) => {
  return request.get<OaSupplyApplyRespVO>({ url: '/oa/supply-apply/get', params: { id } })
}

/** 新增领用申请 */
export const createSupplyApply = (data: OaSupplyApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/supply-apply/create', data })
}

/** 更新领用申请 */
export const updateSupplyApply = (data: OaSupplyApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/supply-apply/update', data })
}

/** 删除领用申请 */
export const deleteSupplyApply = (id: number) => {
  return request.delete<boolean>({ url: '/oa/supply-apply/delete', params: { id } })
}

/** 提交领用申请 */
export const submitSupplyApply = (id: number) => {
  return request.put<boolean>({ url: '/oa/supply-apply/submit', params: { id } })
}

/** 取消领用申请 */
export const cancelSupplyApply = (id: number) => {
  return request.put<boolean>({ url: '/oa/supply-apply/cancel', params: { id } })
}
