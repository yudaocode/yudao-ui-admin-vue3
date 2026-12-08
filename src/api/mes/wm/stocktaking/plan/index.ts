import request from '@/config/axios'

/** MES 盘点方案分页 Request VO */
export interface MesWmStockTakingPlanPageReqVO extends PageParam {
  code?: string // 方案编码
  name?: string // 方案名称
  type?: number // 盘点类型
  status?: number // 状态
}

/** MES 盘点方案新增/修改 Request VO */
export interface MesWmStockTakingPlanSaveReqVO {
  id?: number // 编号
  code: string // 方案编码
  name: string // 方案名称
  type: number // 盘点类型
  startTime?: string // 计划开始时间
  endTime?: string // 计划结束时间
  blindFlag: boolean // 是否盲盘
  frozen: boolean // 是否冻结库存
  remark?: string // 备注
}

/** MES 盘点方案 Response VO */
export interface MesWmStockTakingPlanRespVO {
  id: number // 编号
  code: string // 方案编码
  name: string // 方案名称
  type: number // 盘点类型
  startTime?: string // 计划开始时间
  endTime?: string // 计划结束时间
  blindFlag: boolean // 是否盲盘
  frozen: boolean // 是否冻结库存
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

export const updateStockTakingPlanStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/mes/wm/stocktaking-plan/update-status?id=' + id + '&status=' + status
  })
}

export const getStockTakingPlanPage = async (params: MesWmStockTakingPlanPageReqVO) => {
  return await request.get<PageResult<MesWmStockTakingPlanRespVO[]>>({ url: '/mes/wm/stocktaking-plan/page', params })
}

export const getStockTakingPlan = async (id: number) => {
  return await request.get<MesWmStockTakingPlanRespVO>({ url: '/mes/wm/stocktaking-plan/get?id=' + id })
}

export const createStockTakingPlan = async (data: MesWmStockTakingPlanSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/stocktaking-plan/create', data })
}

export const updateStockTakingPlan = async (data: MesWmStockTakingPlanSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/stocktaking-plan/update', data })
}

export const deleteStockTakingPlan = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/stocktaking-plan/delete?id=' + id })
}

export const exportStockTakingPlan = async (params: MesWmStockTakingPlanPageReqVO) => {
  return await request.download({ url: '/mes/wm/stocktaking-plan/export-excel', params })
}
