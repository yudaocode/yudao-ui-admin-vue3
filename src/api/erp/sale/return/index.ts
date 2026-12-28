import request from '@/config/axios'

/** ERP 销售退货分页 Request VO */
export interface ErpSaleReturnPageReqVO extends PageParam {
  no?: string // 销售单编号
  customerId?: number // 客户编号
  returnTime?: string[] // 退货时间
  remark?: string // 备注
  status?: number // 退货状态，参见 ErpAuditStatus 枚举
  creator?: number // 创建者
  productId?: number // 产品编号
  warehouseId?: number // 仓库编号
  accountId?: number // 结算账号编号
  orderNo?: string // 销售单号
  refundStatus?: number // 退款状态
  refundEnable?: boolean // 是否可退款
}

/** ERP 销售退货 Response VO */
export interface ErpSaleReturnRespVO {
  id: number // 编号
  no: string // 退货单编号
  status: number // 退货状态，参见 ErpAuditStatus 枚举
  customerId: number // 客户编号
  customerName?: string // 客户名称
  accountId: number // 结算账户编号
  saleUserId?: number // 退货员编号
  returnTime: Date // 退货时间
  orderId: number // 销售订单编号
  orderNo: string // 销售订单号
  totalCount: number // 合计数量
  totalPrice: number // 最终合计价格
  refundPrice: number // 已退款金额，单位：元
  totalProductPrice: number // 合计产品价格，单位：元
  totalTaxPrice: number // 合计税额，单位：元
  discountPercent: number // 优惠率，百分比
  discountPrice: number // 优惠金额，单位：元
  otherPrice: number // 其它金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpSaleReturnItemRespVO[] // 退货项列表
  productNames: string // 产品信息
}

/** ERP 销售退货项 Response VO */
export interface ErpSaleReturnItemRespVO {
  id: number // 退货项编号
  orderItemId: number // 销售订单项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productUnitId: number // 产品单位单位
  productPrice?: number // 产品单价
  count: number // 产品数量
  taxPercent?: number // 税率，百分比
  taxPrice?: number // 税额，单位：元
  remark?: string // 备注
  productName: string // 产品名称
  productBarCode: string // 产品条码
  productUnitName: string // 产品单位名称
  stockCount: number // 库存数量
}

/** ERP 销售退货新增/修改 Request VO */
export interface ErpSaleReturnSaveReqVO {
  id?: number // 编号
  accountId?: number // 结算账户编号
  saleUserId?: number // 销售员编号
  returnTime: Date // 退货时间
  orderId: number // 销售订单编号
  discountPercent?: number // 优惠率，百分比
  otherPrice?: number // 其它金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  items?: ErpSaleReturnItemSaveReqVO[] // 退货清单列表
}

/** ERP 销售退货项新增/修改 Request VO */
export interface ErpSaleReturnItemSaveReqVO {
  id?: number // 退货项编号
  orderItemId: number // 销售订单项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productUnitId: number // 产品单位单位
  productPrice?: number // 产品单价
  count: number // 产品数量
  taxPercent?: number // 税率，百分比
  remark?: string // 备注
}

/** 查询销售退货分页 */
export const getSaleReturnPage = async (params: ErpSaleReturnPageReqVO) => {
  return await request.get<PageResult<ErpSaleReturnRespVO>>({
    url: `/erp/sale-return/page`,
    params
  })
}

/** 查询销售退货 */
export const getSaleReturn = async (id: number) => {
  return await request.get<ErpSaleReturnRespVO | null>({ url: `/erp/sale-return/get?id=` + id })
}

/** 新增销售退货 */
export const createSaleReturn = async (data: ErpSaleReturnSaveReqVO) => {
  return await request.post<number>({ url: `/erp/sale-return/create`, data })
}

/** 更新销售退货 */
export const updateSaleReturn = async (data: ErpSaleReturnSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/sale-return/update`, data })
}

/** 更新销售退货的状态 */
export const updateSaleReturnStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/sale-return/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除销售退货 */
export const deleteSaleReturn = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/sale-return/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出销售退货 Excel */
export const exportSaleReturn = async (params: ErpSaleReturnPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/sale-return/export-excel`, params })
}
