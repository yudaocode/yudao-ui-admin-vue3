import request from '@/config/axios'

/** ERP 产品单位分页 Request VO */
export interface ErpProductUnitPageReqVO extends PageParam {
  name?: string // 单位名字
  status?: number // 单位状态，参见 CommonStatusEnum 枚举
}

/** ERP 产品单位 Response VO */
export interface ErpProductUnitRespVO {
  id: number // 单位编号
  name: string // 单位名字
  status: number // 单位状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** ERP 产品单位新增/修改 Request VO */
export interface ErpProductUnitSaveReqVO {
  id?: number // 单位编号
  name: string // 单位名字
  status: number // 单位状态，参见 CommonStatusEnum 枚举
}

/** 查询产品单位分页 */
export const getProductUnitPage = async (params: ErpProductUnitPageReqVO) => {
  return await request.get<PageResult<ErpProductUnitRespVO[]>>({ url: `/erp/product-unit/page`, params })
}

/** 查询产品单位精简列表 */
export const getProductUnitSimpleList = async () => {
  return await request.get<ErpProductUnitRespVO[]>({ url: `/erp/product-unit/simple-list` })
}

/** 查询产品单位 */
export const getProductUnit = async (id: number) => {
  return await request.get<ErpProductUnitRespVO>({ url: `/erp/product-unit/get?id=` + id })
}

/** 新增产品单位 */
export const createProductUnit = async (data: ErpProductUnitSaveReqVO) => {
  return await request.post<number>({ url: `/erp/product-unit/create`, data })
}

/** 更新产品单位 */
export const updateProductUnit = async (data: ErpProductUnitSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/product-unit/update`, data })
}

/** 删除产品单位 */
export const deleteProductUnit = async (id: number) => {
  return await request.delete<boolean>({ url: `/erp/product-unit/delete?id=` + id })
}

/** 导出产品单位 Excel */
export const exportProductUnit = async (params: ErpProductUnitPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/product-unit/export-excel`, params })
}
