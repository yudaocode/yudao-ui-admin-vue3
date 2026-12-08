import request from '@/config/axios'

/** MES 排班计划分页 Request VO */
export interface MesCalPlanPageReqVO extends PageParam {
  code?: string // 计划编码
  name?: string // 计划名称
  shiftType?: number // 轮班方式
  status?: number // 状态
  calendarType?: number // 班组类型
  startDate?: string[] // 开始日期
  endDate?: string[] // 结束日期
}

/** MES 排班计划新增/修改 Request VO */
export interface MesCalPlanSaveReqVO {
  id?: number // 计划编号
  code: string // 计划编码
  name: string // 计划名称
  calendarType: number // 班组类型
  startDate: number // 开始日期
  endDate: number // 结束日期
  shiftType: number // 轮班方式
  shiftMethod?: number // 倒班方式
  shiftCount?: number // 倒班天数
  status?: number // 状态
  remark?: string // 备注
}

/** MES 排班计划 Response VO */
export interface MesCalPlanRespVO {
  id: number // 计划编号
  code: string // 计划编码
  name: string // 计划名称
  calendarType?: number // 班组类型
  startDate: number // 开始日期
  endDate: number // 结束日期
  shiftType?: number // 轮班方式
  shiftMethod?: number // 倒班方式
  shiftCount?: number // 倒班天数
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询排班计划分页 */
export const getPlanPage = async (params: MesCalPlanPageReqVO) => {
  return await request.get<PageResult<MesCalPlanRespVO[]>>({ url: `/mes/cal/plan/page`, params })
}

/** 查询排班计划详情 */
export const getPlan = async (id: number) => {
  return await request.get<MesCalPlanRespVO>({ url: `/mes/cal/plan/get?id=` + id })
}

/** 新增排班计划 */
export const createPlan = async (data: MesCalPlanSaveReqVO) => {
  return await request.post<number>({ url: `/mes/cal/plan/create`, data })
}

/** 修改排班计划 */
export const updatePlan = async (data: MesCalPlanSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/cal/plan/update`, data })
}

/** 确认排班计划 */
export const confirmPlan = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/cal/plan/confirm?id=` + id })
}

/** 删除排班计划 */
export const deletePlan = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/cal/plan/delete?id=` + id })
}

/** 导出排班计划 Excel */
export const exportPlan = async (params: MesCalPlanPageReqVO) => {
  return await request.download({ url: `/mes/cal/plan/export-excel`, params })
}
