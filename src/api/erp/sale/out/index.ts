import request from '@/config/axios'

/** ERP 销售出库分页 Request VO */
export interface ErpSaleOutPageReqVO extends PageParam {
  no?: string // 销售单编号
  customerId?: number // 客户编号
  outTime?: string[] // 出库时间
  remark?: string // 备注
  status?: number // 出库状态，参见 ErpAuditStatus 枚举
  creator?: number // 创建者
  productId?: number // 产品编号
  warehouseId?: number // 仓库编号
  accountId?: number // 结算账号编号
  receiptStatus?: number // 收款状态
  receiptEnable?: boolean // 是否可收款
  orderNo?: string // 销售单号
}

/** ERP 销售出库 Response VO */
export interface ErpSaleOutRespVO {
  id: number // 编号
  no: string // 出库单编号
  status: number // 出库状态，参见 ErpAuditStatus 枚举
  customerId: number // 客户编号
  customerName?: string // 客户名称
  accountId: number // 结算账户编号
  saleUserId?: number // 出库员编号
  outTime: Date // 出库时间
  orderId: number // 销售订单编号
  orderNo: string // 销售订单号
  totalCount: number // 合计数量
  totalPrice: number // 最终合计价格
  receiptPrice: number // 已收款金额，单位：元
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
  items: ErpSaleOutItemRespVO[] // 出库项列表
  productNames: string // 产品信息
}

/** ERP 销售出库项 Response VO */
export interface ErpSaleOutItemRespVO {
  id: number // 出库项编号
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

/** ERP 销售出库新增/修改 Request VO */
export interface ErpSaleOutSaveReqVO {
  id?: number // 编号
  accountId?: number // 结算账户编号
  saleUserId?: number // 销售员编号
  outTime: Date // 出库时间
  orderId: number // 销售订单编号
  discountPercent?: number // 优惠率，百分比
  otherPrice?: number // 其它金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  items?: ErpSaleOutItemSaveReqVO[] // 出库清单列表
}

/** ERP 销售出库项新增/修改 Request VO */
export interface ErpSaleOutItemSaveReqVO {
  id?: number // 出库项编号
  orderItemId: number // 销售订单项编号
  warehouseId: number // 仓库编号
  productId: number // 产品编号
  productUnitId: number // 产品单位单位
  productPrice?: number // 产品单价
  count: number // 产品数量
  taxPercent?: number // 税率，百分比
  remark?: string // 备注
}

/** 查询销售出库分页 */
export const getSaleOutPage = async (params: ErpSaleOutPageReqVO) => {
  return await request.get<PageResult<ErpSaleOutRespVO>>({ url: `/erp/sale-out/page`, params })
}

/** 查询销售出库 */
export const getSaleOut = async (id: number) => {
  return await request.get<ErpSaleOutRespVO | null>({ url: `/erp/sale-out/get?id=` + id })
}

/** 新增销售出库 */
export const createSaleOut = async (data: ErpSaleOutSaveReqVO) => {
  return await request.post<number>({ url: `/erp/sale-out/create`, data })
}

/** 更新销售出库 */
export const updateSaleOut = async (data: ErpSaleOutSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/sale-out/update`, data })
}

/** 更新销售出库的状态 */
export const updateSaleOutStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/sale-out/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除销售出库 */
export const deleteSaleOut = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/sale-out/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出销售出库 Excel */
export const exportSaleOut = async (params: ErpSaleOutPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/sale-out/export-excel`, params })
}
