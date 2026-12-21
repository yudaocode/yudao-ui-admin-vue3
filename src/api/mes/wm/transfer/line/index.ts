import request from '@/config/axios'

/** MES 转移单行 Save Request VO */
export interface MesWmTransferLineSaveReqVO {
  id?: number // 编号
  transferId: number // 转移单编号
  materialStockId: number // 库存记录编号
  itemId: number // 物料编号
  quantity: number // 转移数量
  batchId?: number // 批次编号
  fromWarehouseId: number // 移出仓库编号
  fromLocationId: number // 移出库区编号
  fromAreaId: number // 移出库位编号
  remark?: string // 备注
}

/** MES 转移单行 Response VO */
export interface MesWmTransferLineRespVO {
  id: number // 编号
  transferId?: number // 转移单编号
  materialStockId?: number // 库存记录编号
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 单位名称
  quantity?: number // 转移数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  fromWarehouseId?: number // 移出仓库编号
  fromWarehouseName?: string // 移出仓库名称
  fromLocationId?: number // 移出库区编号
  fromLocationName?: string // 移出库区名称
  fromAreaId?: number // 移出库位编号
  fromAreaName?: string // 移出库位名称
  remark?: string // 备注
}

/** 查询转移单行列表 */
export const getTransferLineList = async (transferId: number) => {
  return await request.get<MesWmTransferLineRespVO[]>({
    url: '/mes/wm/transfer-line/list',
    params: { transferId }
  })
}

/** 查询转移单行 */
export const getTransferLine = async (id: number) => {
  return await request.get<MesWmTransferLineRespVO | null>({
    url: '/mes/wm/transfer-line/get?id=' + id
  })
}

/** 新增转移单行 */
export const createTransferLine = async (data: MesWmTransferLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/transfer-line/create', data })
}

/** 更新转移单行 */
export const updateTransferLine = async (data: MesWmTransferLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer-line/update', data })
}

/** 删除转移单行 */
export const deleteTransferLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/transfer-line/delete?id=' + id })
}
