import request from '@/config/axios'

/** ERP 其它入库单分页 Request VO */
export interface ErpStockInPageReqVO extends PageParam {
  no?: string // 入库单号
  supplierId?: number // 供应商编号
  inTime?: string[] // 入库时间
  status?: number // 状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  creator?: number // 创建者
  productId?: number // 产品编号
  warehouseId?: number // 仓库编号
}

/** ERP 其它入库单 Response VO */
export interface ErpStockInRespVO {
  id: number // 入库编号
  no: string // 入库单号
  supplierId?: number // 供应商编号
  supplierName?: string // 供应商名称
  inTime: Date // 入库时间
  totalCount: number // 合计数量
  totalPrice: number // 合计金额，单位：元
  status: number // 状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  fileUrl?: string // 附件 URL
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpStockInItemRespVO[] // 入库项列表
  productNames: string // 产品信息
}

/** ERP 其它入库项 Response VO */
export interface ErpStockInItemRespVO {
  id: number // 入库项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productPrice: number // 产品单价
  count: number // 产品数量
  remark?: string // 备注
  productName: string // 产品名称
  productBarCode: string // 产品条码
  productUnitName: string // 产品单位名称
  stockCount: number // 库存数量
}

/** ERP 其它入库单新增/修改 Request VO */
export interface ErpStockInSaveReqVO {
  id?: number // 入库编号
  supplierId?: number // 供应商编号
  inTime: Date // 入库时间
  remark?: string // 备注
  fileUrl?: string // 附件 URL
  items: ErpStockInItemSaveReqVO[] // 入库项列表
}

/** ERP 其它入库项新增/修改 Request VO */
export interface ErpStockInItemSaveReqVO {
  id?: number // 入库项编号
  warehouseId: number // 仓库编号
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
  warehouseId: number // 仓库编号
  warehouseName: string // 仓库名称
  totalPrice?: number // 总金额
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[] // 创建成功的名称数组
  updateNames: string[] // 更新成功的名称数组
  failureNames: Record<string, string> // 导入失败集合，key 为名称，value 为失败原因
  rows: ErpProductItemImportRespVO[] // 解析出的明细行，用于单据明细导入回填表单
}

/** 查询其它入库单分页 */
export const getStockInPage = async (params: ErpStockInPageReqVO) => {
  return await request.get<PageResult<ErpStockInRespVO>>({ url: `/erp/stock-in/page`, params })
}

/** 查询其它入库单 */
export const getStockIn = async (id: number) => {
  return await request.get<ErpStockInRespVO | null>({ url: `/erp/stock-in/get?id=` + id })
}

/** 新增其它入库单 */
export const createStockIn = async (data: ErpStockInSaveReqVO) => {
  return await request.post<number>({ url: `/erp/stock-in/create`, data })
}

/** 更新其它入库单 */
export const updateStockIn = async (data: ErpStockInSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/stock-in/update`, data })
}

/** 更新其它入库单的状态 */
export const updateStockInStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/stock-in/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除其它入库单 */
export const deleteStockIn = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/stock-in/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出其它入库单 Excel */
export const exportStockIn = async (params: ErpStockInPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/stock-in/export-excel`, params })
}

/** 下载其它入库单明细导入模板 */
export const importStockInItemTemplate = async () => {
  return await request.download<Blob>({ url: '/erp/stock-in/get-import-template' })
}

/** 导入其它入库单明细 */
export const importStockInItem = async (file: File) => {
  return await request.post<ErpImportRespVO>({
    url: '/erp/stock-in/import',
    data: { file },
    headersType: 'multipart/form-data'
  })
}
