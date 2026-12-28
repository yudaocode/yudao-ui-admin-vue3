import request from '@/config/axios'

/** ERP 采购退货分页 Request VO */
export interface ErpPurchaseReturnPageReqVO extends PageParam {
  no?: string // 采购单编号
  supplierId?: number // 供应商编号
  returnTime?: string[] // 退货时间
  remark?: string // 备注
  status?: number // 退货状态，参见 ErpAuditStatus 枚举
  creator?: number // 创建者
  productId?: number // 产品编号
  warehouseId?: number // 仓库编号
  accountId?: number // 结算账号编号
  orderNo?: string // 采购单号
  refundStatus?: number // 退款状态
  refundEnable?: boolean // 是否可退款
}

/** ERP 采购退货 Response VO */
export interface ErpPurchaseReturnRespVO {
  id: number // 编号
  no: string // 退货单编号
  status: number // 退货状态，参见 ErpAuditStatus 枚举
  supplierId: number // 供应商编号
  supplierName?: string // 供应商名称
  accountId: number // 结算账户编号
  returnTime: Date // 退货时间
  orderId: number // 采购订单编号
  orderNo: string // 采购订单号
  totalCount: number // 合计数量
  totalPrice: number // 最终合计价格
  refundPrice: number // 已退款金额，单位：元
  totalProductPrice: number // 合计产品价格，单位：元
  totalTaxPrice: number // 合计税额，单位：元
  discountPercent: number // 优惠率，百分比
  discountPrice: number // 优惠金额，单位：元
  otherPrice: number // 定金金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpPurchaseReturnItemRespVO[] // 退货项列表
  productNames: string // 产品信息
}

/** ERP 采购退货项 Response VO */
export interface ErpPurchaseReturnItemRespVO {
  id: number // 退货项编号
  orderItemId: number // 采购订单项编号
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

/** ERP 采购退货新增/修改 Request VO */
export interface ErpPurchaseReturnSaveReqVO {
  id?: number // 编号
  accountId?: number // 结算账户编号
  returnTime: Date // 退货时间
  orderId: number // 采购订单编号
  discountPercent?: number // 优惠率，百分比
  otherPrice?: number // 其它金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  items?: ErpPurchaseReturnItemSaveReqVO[] // 退货清单列表
}

/** ERP 采购退货项新增/修改 Request VO */
export interface ErpPurchaseReturnItemSaveReqVO {
  id?: number // 退货项编号
  orderItemId: number // 采购订单项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productUnitId: number // 产品单位单位
  productPrice?: number // 产品单价
  count: number // 产品数量
  taxPercent?: number // 税率，百分比
  remark?: string // 备注
}

/** 查询采购退货分页 */
export const getPurchaseReturnPage = async (params: ErpPurchaseReturnPageReqVO) => {
  return await request.get<PageResult<ErpPurchaseReturnRespVO>>({
    url: `/erp/purchase-return/page`,
    params
  })
}

/** 查询采购退货 */
export const getPurchaseReturn = async (id: number) => {
  return await request.get<ErpPurchaseReturnRespVO | null>({
    url: `/erp/purchase-return/get?id=` + id
  })
}

/** 新增采购退货 */
export const createPurchaseReturn = async (data: ErpPurchaseReturnSaveReqVO) => {
  return await request.post<number>({ url: `/erp/purchase-return/create`, data })
}

/** 更新采购退货 */
export const updatePurchaseReturn = async (data: ErpPurchaseReturnSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/purchase-return/update`, data })
}

/** 更新采购退货的状态 */
export const updatePurchaseReturnStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/purchase-return/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除采购退货 */
export const deletePurchaseReturn = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/purchase-return/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出采购退货 Excel */
export const exportPurchaseReturn = async (params: ErpPurchaseReturnPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/purchase-return/export-excel`, params })
}
