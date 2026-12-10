import request from '@/config/axios'

/** MES 盘点方案参数分页 Request VO */
export interface MesWmStockTakingPlanParamPageReqVO extends PageParam {
  planId?: number // 方案 ID
}

/** MES 盘点方案参数新增/修改 Request VO */
export interface MesWmStockTakingPlanParamSaveReqVO {
  id?: number // 编号
  planId: number // 方案 ID
  type: number // 参数类型
  valueId: number // 参数值 ID
  valueCode?: string // 参数值编码
  valueName?: string // 参数值名称
  remark?: string // 备注
}

/** MES 盘点方案参数 Response VO */
export interface MesWmStockTakingPlanParamRespVO {
  id: number // 编号
  planId: number // 方案 ID
  type: number // 参数类型
  valueId: number // 参数值 ID
  valueCode?: string // 参数值编码
  valueName?: string // 参数值名称
  remark?: string // 备注
}

/** 查询盘点方案参数 */
export const getStockTakingPlanParam = async (id: number) => {
  return await request.get<MesWmStockTakingPlanParamRespVO>({
    url: '/mes/wm/stocktaking-plan-param/get?id=' + id
  })
}

/** 查询盘点方案参数分页 */
export const getStockTakingPlanParamPage = async (params: MesWmStockTakingPlanParamPageReqVO) => {
  return await request.get<PageResult<MesWmStockTakingPlanParamRespVO[]>>({
    url: '/mes/wm/stocktaking-plan-param/page',
    params
  })
}

/** 新增盘点方案参数 */
export const createStockTakingPlanParam = async (data: MesWmStockTakingPlanParamSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/stocktaking-plan-param/create', data })
}

/** 更新盘点方案参数 */
export const updateStockTakingPlanParam = async (data: MesWmStockTakingPlanParamSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/stocktaking-plan-param/update', data })
}

/** 删除盘点方案参数 */
export const deleteStockTakingPlanParam = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/stocktaking-plan-param/delete?id=' + id })
}
