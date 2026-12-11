import request from '@/config/axios'

/** MES 点检保养方案分页 Request VO */
export interface MesDvCheckPlanPageReqVO extends PageParam {
  code?: string // 方案编码
  name?: string // 方案名称
  type?: number // 方案类型
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 点检保养方案新增/修改 Request VO */
export interface MesDvCheckPlanSaveReqVO {
  id?: number // 编号
  code: string // 方案编码
  name: string // 方案名称
  type: number // 方案类型（1=设备点检，2=设备保养）
  startDate?: Date // 开始日期
  endDate?: Date // 结束日期
  cycleType: number // 周期类型（1=天，2=周，3=月，4=年）
  cycleCount: number // 周期数量
  status?: number // 状态
  remark?: string // 备注
}

/** MES 点检保养方案 Response VO */
export interface MesDvCheckPlanRespVO {
  id: number // 编号
  code: string // 方案编码
  name: string // 方案名称
  type: number // 方案类型
  startDate?: Date // 开始日期
  endDate?: Date // 结束日期
  cycleType: number // 周期类型
  cycleCount: number // 周期数量
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询点检保养方案分页 */
export const getCheckPlanPage = async (params: MesDvCheckPlanPageReqVO) => {
  return await request.get<PageResult<MesDvCheckPlanRespVO[]>>({
    url: `/mes/dv/check-plan/page`,
    params
  })
}

/** 查询点检保养方案 */
export const getCheckPlan = async (id: number) => {
  return await request.get<MesDvCheckPlanRespVO>({ url: `/mes/dv/check-plan/get?id=` + id })
}

/** 新增点检保养方案 */
export const createCheckPlan = async (data: MesDvCheckPlanSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/check-plan/create`, data })
}

/** 更新点检保养方案 */
export const updateCheckPlan = async (data: MesDvCheckPlanSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/check-plan/update`, data })
}

/** 启用点检保养方案 */
export const enableCheckPlan = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/dv/check-plan/enable?id=` + id })
}

/** 停用点检保养方案 */
export const disableCheckPlan = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/dv/check-plan/disable?id=` + id })
}

/** 删除点检保养方案 */
export const deleteCheckPlan = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/check-plan/delete?id=` + id })
}

/** 导出点检保养方案 Excel */
export const exportCheckPlan = async (params: MesDvCheckPlanPageReqVO) => {
  return await request.download({ url: `/mes/dv/check-plan/export-excel`, params })
}
