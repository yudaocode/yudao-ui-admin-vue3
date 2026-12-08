import request from '@/config/axios'

/** ERP 库存分页 Request VO */
export interface ErpStockPageReqVO extends PageParam {
  productId?: number // 产品编号
  warehouseId?: number // 仓库编号
}

/** ERP 库存 Response VO */
export interface ErpStockRespVO {
  id: number // 编号
  productId: number // 产品编号
  warehouseId: number // 仓库编号
  count: number // 库存数量
  productName: string // 产品名称
  categoryName: string // 产品分类
  unitName: string // 单位
  warehouseName: string // 仓库名称
}

/** 查询产品库存分页 */
export const getStockPage = async (params: ErpStockPageReqVO) => {
  return await request.get<PageResult<ErpStockRespVO[]>>({ url: `/erp/stock/page`, params })
}

/** 查询产品库存详情 */
export const getStock = async (id: number) => {
  return await request.get<ErpStockRespVO | null>({ url: `/erp/stock/get?id=` + id })
}

/** 查询产品库存详情（按产品 + 仓库） */
export const getStockByProductAndWarehouse = async (productId: number, warehouseId: number) => {
  return await request.get<ErpStockRespVO | null>({
    url: `/erp/stock/get`,
    params: { productId, warehouseId }
  })
}

/** 获得产品库存数量 */
export const getStockCount = async (productId: number) => {
  return await request.get<number>({ url: `/erp/stock/get-count`, params: { productId } })
}

/** 导出产品库存 Excel */
export const exportStock = async (params: ErpStockPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/stock/export-excel`, params })
}
