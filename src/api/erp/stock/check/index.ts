import request from '@/config/axios'

/** ERP 库存盘点单分页 Request VO */
export interface ErpStockCheckPageReqVO extends PageParam {
  no?: string // 盘点单号
  warehouseId?: number // 仓库编号
  checkTime?: string[] // 盘点时间
  status?: number // 状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  creator?: string // 创建者
  productId?: number // 产品编号
}

/** ERP 库存盘点单 Response VO */
export interface ErpStockCheckRespVO {
  id: number // 盘点编号
  no: string // 盘点单号
  checkTime: Date // 盘点时间
  totalCount: number // 合计数量
  totalPrice: number // 合计金额，单位：元
  status: number // 状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  fileUrl?: string // 附件 URL
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpStockCheckItemRespVO[] // 盘点项列表
  productNames: string // 产品信息
}

/** ERP 库存盘点项 Response VO */
export interface ErpStockCheckItemRespVO {
  id: number // 盘点项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productPrice: number // 产品单价
  stockCount: number // 账面数量（当前库存）
  actualCount: number // 实际数量（实际库存）
  count: number // 盈亏数量
  remark?: string // 备注
  productName: string // 产品名称
  productBarCode: string // 产品条码
  productUnitName: string // 产品单位名称
}

/** ERP 库存盘点单新增/修改 Request VO */
export interface ErpStockCheckSaveReqVO {
  id?: number // 盘点编号
  checkTime: Date // 盘点时间
  remark?: string // 备注
  fileUrl?: string // 附件 URL
  items: ErpStockCheckItemSaveReqVO[] // 盘点项列表
}

/** ERP 库存盘点项新增/修改 Request VO */
export interface ErpStockCheckItemSaveReqVO {
  id?: number // 盘点项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productPrice?: number // 产品单价
  stockCount: number // 账面数量（当前库存）
  actualCount: number // 实际数量（实际库存）
  count: number // 盈亏数量
  remark?: string // 备注
}

/** 查询库存盘点单分页 */
export const getStockCheckPage = async (params: ErpStockCheckPageReqVO) => {
  return await request.get<PageResult<ErpStockCheckRespVO[]>>({ url: `/erp/stock-check/page`, params })
}

/** 查询库存盘点单 */
export const getStockCheck = async (id: number) => {
  return await request.get<ErpStockCheckRespVO>({ url: `/erp/stock-check/get?id=` + id })
}

/** 新增库存盘点单 */
export const createStockCheck = async (data: ErpStockCheckSaveReqVO) => {
  return await request.post<number>({ url: `/erp/stock-check/create`, data })
}

/** 更新库存盘点单 */
export const updateStockCheck = async (data: ErpStockCheckSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/stock-check/update`, data })
}

/** 更新库存盘点单的状态 */
export const updateStockCheckStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/stock-check/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 删除库存盘点单 */
export const deleteStockCheck = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/stock-check/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出库存盘点单 Excel */
export const exportStockCheck = async (params: ErpStockCheckPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/stock-check/export-excel`, params })
}
