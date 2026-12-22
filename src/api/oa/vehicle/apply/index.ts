import type { OaVehiclePageReqVO, OaVehicleRespVO } from '../index'
import request from '@/config/axios'

/** 用车申请 Response VO */
export interface OaVehicleApplyRespVO {
  id?: number // 编号
  no?: string // 申请单号
  vehicleId?: number // 车辆编号
  vehicleNo?: string // 车牌号
  userId?: number // 申请人编号
  deptId?: number // 申请部门编号
  startTime?: Date // 预计出车时间
  endTime?: Date // 预计回车时间
  startLocation?: string // 出车地点
  endLocation?: string // 预计回车地点
  reason?: string // 用车事由
  passenger?: string // 随行人
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  returnStatus?: number // 还车状态，字典 oa_vehicle_return_status
  processInstanceId?: string // 流程实例编号
  remark?: string // 备注
  fileUrls: string[] // 附件地址列表
  userName?: string // 申请人姓名
  deptName?: string // 申请部门
  createTime?: Date // 创建时间
}

/** 用车申请新增/修改 Request VO */
export interface OaVehicleApplySaveReqVO {
  id?: number // 编号
  vehicleId?: number // 车辆编号
  startTime?: Date // 预计出车时间
  endTime?: Date // 预计回车时间
  startLocation?: string // 出车地点
  endLocation?: string // 预计回车地点
  reason?: string // 用车事由
  passenger?: string // 随行人
  remark?: string // 备注
  fileUrls: string[] // 附件地址列表
}

/** 用车申请分页 Request VO */
export interface OaVehicleApplyPageReqVO extends PageParam {
  no?: string // 申请单号
  vehicleNo?: string // 车牌号
  status?: number // 审批状态
  returnStatus?: number // 还车状态
  deptId?: number // 申请部门编号
  createTime?: string[] // 创建时间
}

/** 查询本人用车申请分页 */
export const getVehicleApplyPage = (params: OaVehicleApplyPageReqVO) => {
  return request.get<PageResult<OaVehicleApplyRespVO>>({ url: '/oa/vehicle-apply/page', params })
}

/** 查询本人用车申请详情 */
export const getVehicleApply = (id: number) => {
  return request.get<OaVehicleApplyRespVO>({ url: '/oa/vehicle-apply/get', params: { id } })
}

/** 查询可申请的车辆分页 */
export const getAvailableVehiclePage = (params: OaVehiclePageReqVO) => {
  return request.get<PageResult<OaVehicleRespVO>>({ url: '/oa/vehicle-apply/vehicle-page', params })
}

/** 新增用车申请草稿 */
export const createVehicleApply = (data: OaVehicleApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/vehicle-apply/create', data })
}

/** 更新用车申请草稿 */
export const updateVehicleApply = (data: OaVehicleApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/vehicle-apply/update', data })
}

/** 删除用车申请草稿 */
export const deleteVehicleApply = (id: number) => {
  return request.delete<boolean>({ url: '/oa/vehicle-apply/delete', params: { id } })
}

/** 提交用车申请 */
export const submitVehicleApply = (id: number) => {
  return request.put<boolean>({ url: '/oa/vehicle-apply/submit', params: { id } })
}

/** 取消用车申请 */
export const cancelVehicleApply = (id: number) => {
  return request.put<boolean>({ url: '/oa/vehicle-apply/cancel', params: { id } })
}
