import request from '@/config/axios'

/** ERP 收款单分页 Request VO */
export interface ErpFinanceReceiptPageReqVO extends PageParam {
  no?: string // 收款单编号
  receiptTime?: string[] // 收款时间
  customerId?: number // 客户编号
  creator?: number // 创建者
  financeUserId?: number // 财务人员编号
  accountId?: number // 收款账户编号
  status?: number // 收款状态，参见 ErpAuditStatus 枚举
  remark?: string // 备注
  bizNo?: string // 业务编号
}

/** ERP 收款单 Response VO */
export interface ErpFinanceReceiptRespVO {
  id: number // 编号
  no: string // 收款单号
  status: number // 收款状态，参见 ErpAuditStatus 枚举
  receiptTime: Date // 收款时间
  financeUserId?: number // 财务人员编号
  financeUserName?: string // 财务人员名称
  customerId: number // 客户编号
  customerName: string // 客户名称
  accountId: number // 收款账户编号
  accountName: string // 收款账户名称
  totalPrice: number // 合计价格，单位：元
  discountPrice: number // 优惠金额，单位：元
  receiptPrice: number // 实际价格，单位：元
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime: Date // 创建时间
  items: ErpFinanceReceiptItemRespVO[] // 收款项列表
}

/** ERP 收款项 Response VO */
export interface ErpFinanceReceiptItemRespVO {
  id: number // 收款项编号
  bizType: number // 业务类型，参见 ErpBizTypeEnum 枚举
  bizId: number // 业务编号
  bizNo: string // 业务单号
  totalPrice: number // 应收金额，单位：分
  receiptedPrice: number // 已收金额，单位：分
  receiptPrice: number // 本次收款，单位：分
  remark?: string // 备注
}

/** ERP 收款单新增/修改 Request VO */
export interface ErpFinanceReceiptSaveReqVO {
  id?: number // 编号
  receiptTime: Date // 收款时间
  financeUserId?: number // 财务人员编号
  customerId: number // 客户编号
  accountId: number // 收款账户编号
  discountPrice: number // 优惠金额，单位：元
  remark?: string // 备注
  items: ErpFinanceReceiptItemSaveReqVO[] // 收款项列表
}

/** ERP 收款项新增/修改 Request VO */
export interface ErpFinanceReceiptItemSaveReqVO {
  id?: number // 收款项编号
  bizType: number // 业务类型，参见 ErpBizTypeEnum 枚举
  bizId: number // 业务编号
  receiptedPrice: number // 已收金额，单位：分
  receiptPrice: number // 本次收款，单位：分
  remark?: string // 备注
}

/** 查询收款单分页 */
export const getFinanceReceiptPage = async (params: ErpFinanceReceiptPageReqVO) => {
  return await request.get<PageResult<ErpFinanceReceiptRespVO>>({
    url: `/erp/finance-receipt/page`,
    params
  })
}

/** 查询收款单 */
export const getFinanceReceipt = async (id: number) => {
  return await request.get<ErpFinanceReceiptRespVO | null>({
    url: `/erp/finance-receipt/get?id=` + id
  })
}

/** 新增收款单 */
export const createFinanceReceipt = async (data: ErpFinanceReceiptSaveReqVO) => {
  return await request.post<number>({ url: `/erp/finance-receipt/create`, data })
}

/** 更新收款单 */
export const updateFinanceReceipt = async (data: ErpFinanceReceiptSaveReqVO) => {
  return await request.put<boolean>({ url: `/erp/finance-receipt/update`, data })
}

/** 更新收款单的状态 */
export const updateFinanceReceiptStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: `/erp/finance-receipt/update-status`,
    params: {
      id,
      status
    }
  })
}

/** 批量删除收款单 */
export const deleteFinanceReceipt = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/erp/finance-receipt/delete`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 导出收款单 Excel */
export const exportFinanceReceipt = async (params: ErpFinanceReceiptPageReqVO) => {
  return await request.download<Blob>({ url: `/erp/finance-receipt/export-excel`, params })
}
