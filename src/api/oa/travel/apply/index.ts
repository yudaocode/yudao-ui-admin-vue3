import request from '@/config/axios'

/** 出差申请 Response VO */
export interface OaTravelApplyRespVO {
  id: number // 编号
  no?: string // 单据编号
  reason?: string // 出差事由
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  days?: number // 出差天数
  companion?: string // 同行人
  estimatedPrice?: number // 预计费用（元）
  reimburseStatus?: boolean // 报销状态，true 已报销
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  creator?: string // 申请人编号
  creatorName?: string // 申请人姓名
  deptId?: number // 申请部门编号
  deptName?: string // 申请部门
  createTime?: Date // 创建时间
  remark?: string // 备注
  items: TravelApplyItemVO[] // 明细
  fileUrls: string[] // 附件地址列表
}

/** 出差申请新增/修改 Request VO */
export interface OaTravelApplySaveReqVO {
  id?: number // 编号，新建时不传
  reason?: string // 出差事由
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  companion?: string // 同行人
  estimatedPrice?: number // 预计费用（元）
  remark?: string // 备注
  items: TravelApplyItemVO[] // 行程明细
  fileUrls: string[] // 附件地址列表
}

/** 出差申请明细 */
export interface TravelApplyItemVO {
  departureAreaId?: number // 出发地区编号
  arrivalAreaId?: number // 到达地区编号
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  transportType?: number // 交通方式，字典 oa_transport_type
  remark?: string // 备注
}

/** 出差申请分页 Request VO */
export interface OaTravelApplyPageReqVO extends PageParam {
  no?: string // 单据编号
  status?: number // 审批状态
  deptId?: number // 申请部门编号
  createTime?: string[] // 创建时间
  reimburseStatus?: boolean // 报销状态
}

/** 查询本人出差申请分页 */
export const getTravelApplyPage = (params: OaTravelApplyPageReqVO) => {
  return request.get<PageResult<OaTravelApplyRespVO>>({ url: '/oa/travel-apply/page', params })
}

/** 获得本人已通过的出差申请 */
export const getApprovedTravelApplyList = () => {
  return request.get<OaTravelApplyRespVO[]>({ url: '/oa/travel-apply/approved-list' })
}

/** 查询出差申请详情 */
export const getTravelApply = (id: number) => {
  return request.get<OaTravelApplyRespVO>({ url: '/oa/travel-apply/get', params: { id } })
}

/** 新增出差申请草稿 */
export const createTravelApply = (data: OaTravelApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/travel-apply/create', data })
}

/** 更新出差申请草稿 */
export const updateTravelApply = (data: OaTravelApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/travel-apply/update', data })
}

/** 提交出差申请 */
export const submitTravelApply = (id: number) => {
  return request.post<boolean>({ url: '/oa/travel-apply/submit', data: { id } })
}

/** 撤回出差申请 */
export const cancelTravelApply = (id: number) => {
  return request.put<boolean>({ url: '/oa/travel-apply/cancel', params: { id } })
}

/** 删除出差申请 */
export const deleteTravelApply = (id: number) => {
  return request.delete<boolean>({ url: '/oa/travel-apply/delete', params: { id } })
}
