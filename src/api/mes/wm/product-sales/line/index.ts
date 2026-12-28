import request from '@/config/axios'

/** MES 销售出库单行分页 Request VO */
export interface MesWmProductSalesLinePageReqVO extends PageParam {
  salesId?: number // 出库单ID
  clientId?: number // 客户编号
  salesIds?: number[] // 出库单编号列表（内部使用，客户过滤时自动填充）
}

/** MES 销售出库单行新增/修改 Request VO */
export interface MesWmProductSalesLineSaveReqVO {
  id?: number // 编号
  salesId: number // 出库单ID
  noticeLineId?: number // 发货通知单行ID
  itemId: number // 物料ID
  quantity: number // 出库数量
  batchId?: number // 批次ID
  batchCode?: string // 批次号
  oqcCheckFlag?: boolean // 是否出厂检验
  remark?: string // 备注
}

/** MES 销售出库单行 Response VO */
export interface MesWmProductSalesLineRespVO {
  id: number // 编号
  salesId?: number // 出库单ID
  noticeLineId?: number // 发货通知单行ID
  itemId?: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 单位名称
  quantity?: number // 出库数量
  batchId?: number // 批次ID
  batchCode?: string // 批次号
  oqcCheckFlag?: boolean // 是否出厂检验
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询销售出库单行分页 */
export const getProductSalesLinePage = async (params: MesWmProductSalesLinePageReqVO) => {
  return await request.get<PageResult<MesWmProductSalesLineRespVO>>({
    url: '/mes/wm/product-sales-line/page',
    params
  })
}

/** 查询销售出库单行 */
export const getProductSalesLine = async (id: number) => {
  return await request.get<MesWmProductSalesLineRespVO | null>({
    url: '/mes/wm/product-sales-line/get?id=' + id
  })
}

/** 新增销售出库单行 */
export const createProductSalesLine = async (data: MesWmProductSalesLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-sales-line/create', data })
}

/** 更新销售出库单行 */
export const updateProductSalesLine = async (data: MesWmProductSalesLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales-line/update', data })
}

/** 删除销售出库单行 */
export const deleteProductSalesLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-sales-line/delete?id=' + id })
}
