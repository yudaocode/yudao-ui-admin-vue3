import request from '@/config/axios'

/** ERP 库存调拨单分页 Request VO */
export interface ErpStockMovePageReqVO extends PageParam {
  no?: string // 调拨单号
  moveTime?: string[] // 调拨时间
  status?: number // 状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  creator?: number // 创建者
  productId?: number // 产品编号
  fromWarehouseId?: number // 调出仓库编号
}

/** ERP 库存调拨单 Response VO */
export interface ErpStockMoveRespVO {
  id: number // 调拨编号
  no: string // 调拨单号
  moveTime: Date // 调拨时间
  totalCount: number // 合计数量
  totalPrice: number // 合计金额，单位：元
  status: number // 状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  fileUrl?: string // 附件 URL
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpStockMoveItemRespVO[] // 调拨项列表
  productNames: string // 产品信息
}

/** ERP 库存调拨项 Response VO */
export interface ErpStockMoveItemRespVO {
  id: number // 调拨项编号
  fromWarehouseId: number // 调出仓库编号
  toWarehouseId: number // 调入仓库编号
  productId: number // 产品编号
  productPrice: number // 产品单价
  count: number // 产品数量
  remark?: string // 备注
  productName: string // 产品名称
  productBarCode: string // 产品条码
  productUnitName: string // 产品单位名称
  stockCount: number // 库存数量
}

/** ERP 库存调拨单新增/修改 Request VO */
export interface ErpStockMoveSaveReqVO {
  id?: number // 调拨编号
  customerId?: number // 客户编号
  moveTime: Date // 调拨时间
  remark?: string // 备注
  fileUrl?: string // 附件 URL
  items: ErpStockMoveItemSaveReqVO[] // 调拨项列表
}

/** ERP 库存调拨项新增/修改 Request VO */
export interface ErpStockMoveItemSaveReqVO {
  id?: number // 调拨项编号
  fromWarehouseId: number // 调出仓库编号
  toWarehouseId: number // 调入仓库编号
  productId: number // 产品编号
  productPrice?: number // 产品单价
  count: number // 产品数量
  remark?: string // 备注
}

/** ERP 单据产品明细导入结果 VO */
export interface ErpProductItemImportRespVO {
  productId: number // 产品编号
  productUnitId: number // 产品单位编号
  productUnitName?: string // 产品单位名称
  productBarCode: string // 产品条码
  productPrice?: number // 产品单价
  stockCount: number // 库存数量
  count: number // 数量
  remark?: string // 备注
  fromWarehouseId: number // 调出仓库编号
  fromWarehouseName: string // 调出仓库名称
  toWarehouseId: number // 调入仓库编号
  toWarehouseName: string // 调入仓库名称
  totalPrice?: number // 总金额
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[] // 创建成功的名称数组
  updateNames: string[] // 更新成功的名称数组
  failureNames: Record<string, string> // 导入失败集合，key 为名称，value 为失败原因
  rows: ErpProductItemImportRespVO[] // 解析出的明细行，用于单据明细导入回填表单
}

/** 查询库存调拨单分页 */
export const getStockMovePage = async (params: ErpStockMovePageReqVO) => {
  return await request.get<PageResult<ErpStockMoveRespVO>>({ url: `/erp/stock-move/page`, params })
}

/** 查询库存调拨单 */
export const getStockMove = async (id: number) => {
  return await request.get<ErpStockMoveRespVO | null>({ url: `/erp/stock-move/get?id=` + id })
}

/** 新增库存调拨单 */
export const createStockMove = async (data: ErpStockMoveSaveReqVO) => {
  return await request.post<number>({ url: `/erp/stock-move/create`, data })
}

/** 更新库存调拨单 */
export const updateStockMove = async (data: ErpStockMoveSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/stock-move/update`, data })
}

/** 更新库存调拨单的状态 */
export const updateStockMoveStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/stock-move/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除库存调拨单 */
export const deleteStockMove = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/stock-move/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出库存调拨单 Excel */
export const exportStockMove = async (params: ErpStockMovePageReqVO) => {
  return await request.download<Blob>({ url: `/erp/stock-move/export-excel`, params })
}

/** 下载库存调拨单明细导入模板 */
export const importStockMoveItemTemplate = async () => {
  return await request.download<Blob>({ url: '/erp/stock-move/get-import-template' })
}

/** 导入库存调拨单明细 */
export const importStockMoveItem = async (file: File) => {
  return await request.post<ErpImportRespVO>({
    url: '/erp/stock-move/import',
    data: { file },
    headersType: 'multipart/form-data'
  })
}
