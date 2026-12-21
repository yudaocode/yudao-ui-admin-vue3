import request from '@/config/axios'

/** MES 调拨明细 Save Request VO */
export interface MesWmTransferDetailSaveReqVO {
  id?: number // 编号
  lineId: number // 转移单行编号
  transferId: number // 转移单编号
  itemId: number // 物料编号
  quantity: number // 上架数量
  batchId?: number // 批次编号
  toWarehouseId: number // 移入仓库编号
  toLocationId: number // 移入库区编号
  toAreaId: number // 移入库位编号
  remark?: string // 备注
}

/** MES 调拨明细 Response VO */
export interface MesWmTransferDetailRespVO {
  id: number // 编号
  lineId?: number // 转移单行编号
  transferId?: number // 转移单编号
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 单位名称
  quantity?: number // 上架数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  toWarehouseId?: number // 移入仓库编号
  toWarehouseName?: string // 移入仓库名称
  toLocationId?: number // 移入库区编号
  toLocationName?: string // 移入库区名称
  toAreaId?: number // 移入库位编号
  toAreaName?: string // 移入库位名称
  remark?: string // 备注
}

/** 查询调拨明细列表（按行编号） */
export const getTransferDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmTransferDetailRespVO[]>({
    url: '/mes/wm/transfer-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询调拨明细 */
export const getTransferDetail = async (id: number) => {
  return await request.get<MesWmTransferDetailRespVO | null>({
    url: '/mes/wm/transfer-detail/get?id=' + id
  })
}

/** 新增调拨明细 */
export const createTransferDetail = async (data: MesWmTransferDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/transfer-detail/create', data })
}

/** 更新调拨明细 */
export const updateTransferDetail = async (data: MesWmTransferDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer-detail/update', data })
}

/** 删除调拨明细 */
export const deleteTransferDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/transfer-detail/delete?id=' + id })
}
