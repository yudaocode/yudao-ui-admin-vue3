import request from '@/config/axios'

/** ERP 采购订单分页 Request VO */
export interface ErpPurchaseOrderPageReqVO extends PageParam {
  no?: string // 采购单编号
  supplierId?: number // 供应商编号
  orderTime?: string[] // 采购时间
  remark?: string // 备注
  status?: number // 采购状态，参见 ErpAuditStatus 枚举
  creator?: number // 创建者
  productId?: number // 产品编号
  inStatus?: number // 入库状态
  returnStatus?: number // 退货状态
  inEnable?: boolean // 是否可入库
  returnEnable?: boolean // 是否可退货
}

/** ERP 采购订单 Response VO */
export interface ErpPurchaseOrderRespVO {
  id: number // 编号
  no: string // 采购单编号
  status: number // 采购状态，参见 ErpAuditStatus 枚举
  supplierId: number // 供应商编号
  supplierName?: string // 供应商名称
  accountId: number // 结算账户编号
  orderTime: Date // 采购时间
  totalCount: number // 合计数量
  totalPrice: number // 最终合计价格
  totalProductPrice: number // 合计产品价格，单位：元
  totalTaxPrice: number // 合计税额，单位：元
  discountPercent: number // 优惠率，百分比
  discountPrice: number // 优惠金额，单位：元
  depositPrice: number // 定金金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpPurchaseOrderItemRespVO[] // 订单项列表
  productNames: string // 产品信息
  inCount: number // 采购入库数量
  returnCount: number // 采购退货数量
}

/** ERP 采购订单项 Response VO */
export interface ErpPurchaseOrderItemRespVO {
  id: number // 订单项编号
  productId: number // 产品编号
  productUnitId: number // 产品单位单位
  productPrice?: number // 产品单价
  count: number // 产品数量
  taxPercent?: number // 税率，百分比
  taxPrice?: number // 税额，单位：元
  remark?: string // 备注
  inCount: number // 采购入库数量
  returnCount: number // 采购退货数量
  productName: string // 产品名称
  productBarCode: string // 产品条码
  productUnitName: string // 产品单位名称
  stockCount: number // 库存数量
}

/** ERP 采购订单新增/修改 Request VO */
export interface ErpPurchaseOrderSaveReqVO {
  id?: number // 编号
  supplierId: number // 供应商编号
  accountId?: number // 结算账户编号
  orderTime: Date // 采购时间
  discountPercent?: number // 优惠率，百分比
  depositPrice?: number // 定金金额，单位：元
  fileUrl?: string // 附件地址
  remark?: string // 备注
  items?: ErpPurchaseOrderItemSaveReqVO[] // 订单清单列表
}

/** ERP 采购订单项新增/修改 Request VO */
export interface ErpPurchaseOrderItemSaveReqVO {
  id?: number // 订单项编号
  productId: number // 产品编号
  productUnitId: number // 产品单位单位
  productPrice?: number // 产品单价
  count: number // 产品数量
  taxPercent?: number // 税率，百分比
  remark?: string // 备注
}

/**
 * ERP 采购单据明细表单行（前端独有）
 *
 * 采购订单、入库、退货表单共用的明细行，含前端计算与回填字段，不是后端 VO
 */
export interface PurchaseOrderItemVO {
  id?: number // 明细编号
  orderItemId?: number // 采购订单项编号
  productId?: number // 产品编号
  productName?: string // 产品名称
  productUnitId?: number // 产品单位编号
  productUnitName?: string // 产品单位名称
  productBarCode?: string // 产品条码
  productPrice?: number // 产品单价
  stockCount?: number // 库存数量
  count: number // 产品数量
  totalCount?: number // 原订单项数量
  inCount?: number // 采购入库数量
  returnCount?: number // 采购退货数量
  totalProductPrice?: number // 产品金额，单位：元
  taxPercent?: number // 税率，百分比
  taxPrice?: number // 税额，单位：元
  totalPrice?: number // 总金额，单位：元
  remark?: string // 备注
  warehouseId?: number // 仓库编号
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
  taxPercent?: number // 税率
  totalProductPrice?: number // 产品金额
  taxPrice?: number // 税额
  totalPrice?: number // 总金额
}

/** ERP 通用导入 Response VO */
export interface ErpImportRespVO {
  createNames: string[] // 创建成功的名称数组
  updateNames: string[] // 更新成功的名称数组
  failureNames: Record<string, string> // 导入失败集合，key 为名称，value 为失败原因
  rows: ErpProductItemImportRespVO[] // 解析出的明细行，用于单据明细导入回填表单
}

/** 查询采购订单分页 */
export const getPurchaseOrderPage = async (params: ErpPurchaseOrderPageReqVO) => {
  return await request.get<PageResult<ErpPurchaseOrderRespVO>>({
    url: `/erp/purchase-order/page`,
    params
  })
}

/** 查询采购订单 */
export const getPurchaseOrder = async (id: number) => {
  return await request.get<ErpPurchaseOrderRespVO | null>({
    url: `/erp/purchase-order/get?id=` + id
  })
}

/** 新增采购订单 */
export const createPurchaseOrder = async (data: ErpPurchaseOrderSaveReqVO) => {
  return await request.post<number>({ url: `/erp/purchase-order/create`, data })
}

/** 更新采购订单 */
export const updatePurchaseOrder = async (data: ErpPurchaseOrderSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/purchase-order/update`, data })
}

/** 更新采购订单的状态 */
export const updatePurchaseOrderStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/purchase-order/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除采购订单 */
export const deletePurchaseOrder = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/purchase-order/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出采购订单 Excel */
export const exportPurchaseOrder = async (params: ErpPurchaseOrderPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/purchase-order/export-excel`, params })
}

/** 下载采购订单明细导入模板 */
export const importPurchaseOrderItemTemplate = async () => {
  return await request.download<Blob>({ url: '/erp/purchase-order/get-import-template' })
}

/** 导入采购订单明细 */
export const importPurchaseOrderItem = async (file: File) => {
  return await request.post<ErpImportRespVO>({
    url: '/erp/purchase-order/import',
    data: { file },
    headersType: 'multipart/form-data'
  })
}
