import request from '@/config/axios'

/** ERP 付款单分页 Request VO */
export interface ErpFinancePaymentPageReqVO extends PageParam {
  no?: string // 付款单编号
  paymentTime?: string[] // 付款时间
  supplierId?: number // 供应商编号
  creator?: number // 创建者
  financeUserId?: number // 财务人员编号
  accountId?: number // 结算账户编号
  status?: number // 付款状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  bizNo?: string // 业务编号
}

/** ERP 付款单 Response VO */
export interface ErpFinancePaymentRespVO {
  id: number // 编号
  no: string // 付款单号
  status: number // 付款状态，参见 ErpAuditStatus 枚举
  paymentTime: Date // 付款时间
  financeUserId?: number // 财务人员编号
  financeUserName?: string // 财务人员名称
  supplierId: number // 供应商编号
  supplierName: string // 供应商名称
  accountId: number // 付款账户编号
  accountName: string // 付款账户名称
  totalPrice: number // 合计价格，单位：元
  discountPrice: number // 优惠金额，单位：元
  paymentPrice: number // 实际价格，单位：元
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpFinancePaymentItemRespVO[] // 付款项列表
}

/** ERP 付款项 Response VO */
export interface ErpFinancePaymentItemRespVO {
  id: number // 付款项编号
  bizType: number // 业务类型，参见 ErpBizTypeEnum 枚举
  bizId: number // 业务编号
  bizNo: string // 业务单号
  totalPrice: number // 应付金额，单位：分
  paidPrice: number // 已付金额，单位：分
  paymentPrice: number // 本次付款，单位：分
  remark?: string // 备注
}

/** ERP 付款单新增/修改 Request VO */
export interface ErpFinancePaymentSaveReqVO {
  id?: number // 编号
  paymentTime: Date // 付款时间
  financeUserId?: number // 财务人员编号
  supplierId: number // 供应商编号
  accountId: number // 付款账户编号
  discountPrice: number // 优惠金额，单位：元
  remark?: string // 备注
  items: ErpFinancePaymentItemSaveReqVO[] // 付款项列表
}

/** ERP 付款项新增/修改 Request VO */
export interface ErpFinancePaymentItemSaveReqVO {
  id?: number // 付款项编号
  bizType: number // 业务类型，参见 ErpBizTypeEnum 枚举
  bizId: number // 业务编号
  paidPrice: number // 已付金额，单位：分
  paymentPrice: number // 本次付款，单位：分
  remark?: string // 备注
}

/** 查询付款单分页 */
export const getFinancePaymentPage = async (params: ErpFinancePaymentPageReqVO) => {
  return await request.get<PageResult<ErpFinancePaymentRespVO>>({
    url: `/erp/finance-payment/page`,
    params
  })
}

/** 查询付款单 */
export const getFinancePayment = async (id: number) => {
  return await request.get<ErpFinancePaymentRespVO | null>({
    url: `/erp/finance-payment/get?id=` + id
  })
}

/** 新增付款单 */
export const createFinancePayment = async (data: ErpFinancePaymentSaveReqVO) => {
  return await request.post<number>({ url: `/erp/finance-payment/create`, data })
}

/** 更新付款单 */
export const updateFinancePayment = async (data: ErpFinancePaymentSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/finance-payment/update`, data })
}

/** 更新付款单的状态 */
export const updateFinancePaymentStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/finance-payment/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除付款单 */
export const deleteFinancePayment = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/finance-payment/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出付款单 Excel */
export const exportFinancePayment = async (params: ErpFinancePaymentPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/finance-payment/export-excel`, params })
}
