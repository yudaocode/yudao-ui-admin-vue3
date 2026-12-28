import request from '@/config/axios'

/** MES 盘点结果分页 Request VO */
export interface MesWmStockTakingTaskResultPageReqVO extends PageParam {
  taskId?: number // 任务编号
  itemId?: number // 物料编号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
}

/** MES 盘点结果新增/修改 Request VO */
export interface MesWmStockTakingTaskResultSaveReqVO {
  id?: number // 编号
  taskId: number // 任务 ID
  lineId?: number // 任务行 ID
  materialStockId?: number // 库存台账 ID
  itemId: number // 物料 ID
  batchId?: number // 批次 ID
  batchCode?: string // 批次编码
  warehouseId: number // 仓库 ID
  locationId: number // 库区 ID
  areaId: number // 库位 ID
  takingQuantity: number // 盘点数量
  remark?: string // 备注
}

/** MES 盘点结果 Response VO */
export interface MesWmStockTakingTaskResultRespVO {
  id: number // 编号
  taskId: number // 任务 ID
  lineId: number // 任务行 ID
  materialStockId?: number // 库存台账 ID
  itemId: number // 物料 ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  batchId?: number // 批次 ID
  batchCode?: string // 批次编码
  warehouseId?: number // 仓库 ID
  warehouseName?: string // 仓库名称
  locationId?: number // 库区 ID
  locationName?: string // 库区名称
  areaId?: number // 库位 ID
  areaName?: string // 库位名称
  quantity?: number // 账面数量
  takingQuantity?: number // 实盘数量
  createTime: Date // 创建时间
  remark?: string // 备注
}

/** 查询盘点结果分页 */
export const getStockTakingResultPage = async (params: MesWmStockTakingTaskResultPageReqVO) => {
  return await request.get<PageResult<MesWmStockTakingTaskResultRespVO>>({
    url: '/mes/wm/stocktaking-task-result/page',
    params
  })
}

/** 查询盘点结果 */
export const getStockTakingResult = async (id: number) => {
  return await request.get<MesWmStockTakingTaskResultRespVO | null>({
    url: '/mes/wm/stocktaking-task-result/get',
    params: { id }
  })
}

/** 新增盘点结果 */
export const createStockTakingResult = async (data: MesWmStockTakingTaskResultSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/stocktaking-task-result/create', data })
}

/** 更新盘点结果 */
export const updateStockTakingResult = async (data: MesWmStockTakingTaskResultSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/stocktaking-task-result/update', data })
}

/** 删除盘点结果 */
export const deleteStockTakingResult = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/stocktaking-task-result/delete?id=' + id })
}
