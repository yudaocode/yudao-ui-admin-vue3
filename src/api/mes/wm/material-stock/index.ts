import request from '@/config/axios'

/** MES 库存台账分页 Request VO */
export interface MesWmMaterialStockPageReqVO extends PageParam {
  virtualFilter?: string // 虚拟仓过滤模式
  itemTypeId?: number // 物料分类编号
  itemId?: number // 物料编号
  batchCode?: string // 批次号
  batchId?: number // 批次编号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  vendorId?: number // 供应商编号
  frozen?: boolean // 是否冻结
}

/** MES 库存台账冻结/解冻 Request VO */
export interface MesWmMaterialStockFreezeReqVO {
  id: number // 编号
  frozen: boolean // 是否冻结
}

/** MES 库存台账 Response VO */
export interface MesWmMaterialStockRespVO {
  id: number // 编号
  itemTypeId?: number // 物料分类编号
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId: number // 仓库编号
  warehouseCode?: string // 仓库编码
  warehouseName?: string // 仓库名称
  locationId?: number // 库区编号
  locationName?: string // 库区名称
  areaId?: number // 库位编号
  areaName?: string // 库位名称
  vendorId?: number // 供应商编号
  vendorName?: string // 供应商名称
  quantity: number // 在库数量
  receiptTime?: Date // 入库时间
  frozen: boolean // 是否冻结
  createTime: Date // 创建时间
}

/** 查询库存台账分页 */
export const getMaterialStockPage = async (params: MesWmMaterialStockPageReqVO) => {
  return await request.get<PageResult<MesWmMaterialStockRespVO>>({
    url: '/mes/wm/material-stock/page',
    params
  })
}

/** 查询库存台账 */
export const getMaterialStock = async (id: number) => {
  return await request.get<MesWmMaterialStockRespVO | null>({
    url: '/mes/wm/material-stock/get?id=' + id
  })
}

/** 更新库存冻结状态 */
export const updateMaterialStockFrozen = async (data: MesWmMaterialStockFreezeReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/material-stock/update-frozen', data })
}

/** 导出库存台账 Excel */
export const exportMaterialStock = async (params: MesWmMaterialStockPageReqVO) => {
  return await request.download({ url: '/mes/wm/material-stock/export-excel', params })
}
