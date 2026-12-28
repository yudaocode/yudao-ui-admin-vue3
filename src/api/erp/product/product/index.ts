import request from '@/config/axios'

/** ERP 产品分页 Request VO */
export interface ErpProductPageReqVO extends PageParam {
  name?: string // 产品名称
  categoryId?: number // 产品分类编号
  createTime?: string[] // 创建时间
}

/** ERP 产品 Response VO */
export interface ErpProductRespVO {
  id: number // 产品编号
  name: string // 产品名称
  barCode: string // 产品条码
  categoryId: number // 产品分类编号
  categoryName: string // 产品分类
  unitId: number // 单位编号
  unitName: string // 单位
  status: number // 产品状态，参见 CommonStatusEnum 枚举
  standard?: string // 产品规格
  remark?: string // 产品备注
  expiryDay?: number // 保质期天数
  weight?: number // 基础重量（kg）
  purchasePrice?: number // 采购价格，单位：元
  salePrice?: number // 销售价格，单位：元
  minPrice?: number // 最低价格，单位：元
  createTime: Date // 创建时间
}

/** ERP 产品新增/修改 Request VO */
export interface ProductSaveReqVO {
  id?: number // 产品编号
  name: string // 产品名称
  barCode: string // 产品条码
  categoryId: number // 产品分类编号
  unitId: number // 单位编号
  status: number // 产品状态，参见 CommonStatusEnum 枚举
  standard?: string // 产品规格
  remark?: string // 产品备注
  expiryDay?: number // 保质期天数
  weight?: number // 基础重量（kg）
  purchasePrice?: number // 采购价格，单位：元
  salePrice?: number // 销售价格，单位：元
  minPrice?: number // 最低价格，单位：元
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[] // 创建成功的名称数组
  updateNames: string[] // 更新成功的名称数组
  failureNames: Record<string, string> // 导入失败集合，key 为名称，value 为失败原因
}

/** 查询产品分页 */
export const getProductPage = async (params: ErpProductPageReqVO) => {
  return await request.get<PageResult<ErpProductRespVO>>({ url: `/erp/product/page`, params })
}

/** 查询产品精简列表 */
export const getSimpleProductList = async (status?: number) => {
  return await request.get<ErpProductRespVO[]>({
    url: `/erp/product/simple-list`,
    params: { status }
  })
}

/** 查询产品 */
export const getProduct = async (id: number) => {
  return await request.get<ErpProductRespVO>({ url: `/erp/product/get?id=` + id })
}

/** 新增产品 */
export const createProduct = async (data: ProductSaveReqVO) => {
  return await request.post<number>({ url: `/erp/product/create`, data })
}

/** 更新产品 */
export const updateProduct = async (data: ProductSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/product/update`, data })
}

/** 删除产品 */
export const deleteProduct = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/product/delete?id=` + id })
}

/** 导出产品 Excel */
export const exportProduct = async (params: ErpProductPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/product/export-excel`, params })
}

/** 下载产品导入模板 */
export const importProductTemplate = async () => {
  return await request.download<Blob>({ url: '/erp/product/get-import-template' })
}

/** 导入产品 */
export const importProduct = async (file: File, updateSupport: boolean) => {
  return await request.post<ErpImportRespVO>({
    url: '/erp/product/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
