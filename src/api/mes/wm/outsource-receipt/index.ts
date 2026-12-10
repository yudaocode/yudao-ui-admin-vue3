import request from '@/config/axios'

/** MES 外协入库单分页 Request VO */
export interface MesWmOutsourceReceiptPageReqVO extends PageParam {
  code?: string // 入库单编码
  name?: string // 入库单名称
  vendorId?: number // 供应商编号
  receiptDate?: string[] // 入库日期
  status?: number // 状态
  workOrderCode?: string // 外协工单编码
}

/** MES 外协入库单新增/修改 Request VO */
export interface MesWmOutsourceReceiptSaveReqVO {
  id?: number // 编号
  code: string // 入库单编码
  name: string // 入库单名称
  workOrderId: number // 外协工单编号
  vendorId: number // 供应商编号
  receiptDate: string // 入库日期
  remark?: string // 备注
}

/** MES 外协入库单 Response VO */
export interface MesWmOutsourceReceiptRespVO {
  id: number // 编号
  code: string // 入库单编码
  name?: string // 入库单名称
  workOrderId?: number // 外协工单编号
  workOrderCode?: string // 外协工单编码
  vendorId?: number // 供应商编号
  vendorName?: string // 供应商名称
  receiptDate?: string // 入库日期
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询外协入库单分页 */
export const getOutsourceReceiptPage = async (params: MesWmOutsourceReceiptPageReqVO) => {
  return await request.get<PageResult<MesWmOutsourceReceiptRespVO[]>>({
    url: '/mes/wm/outsource-receipt/page',
    params
  })
}

/** 查询外协入库单 */
export const getOutsourceReceipt = async (id: number) => {
  return await request.get<MesWmOutsourceReceiptRespVO>({
    url: '/mes/wm/outsource-receipt/get?id=' + id
  })
}

/** 新增外协入库单 */
export const createOutsourceReceipt = async (data: MesWmOutsourceReceiptSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/outsource-receipt/create', data })
}

/** 更新外协入库单 */
export const updateOutsourceReceipt = async (data: MesWmOutsourceReceiptSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt/update', data })
}

/** 删除外协入库单 */
export const deleteOutsourceReceipt = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/outsource-receipt/delete?id=' + id })
}

/** 提交外协入库单 */
export const submitOutsourceReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt/submit?id=' + id })
}

/** 执行上架 */
export const stockOutsourceReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt/stock?id=' + id })
}

/** 完成入库 */
export const finishOutsourceReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt/finish?id=' + id })
}

/** 取消外协入库单 */
export const cancelOutsourceReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt/cancel?id=' + id })
}

/** 导出外协入库单 Excel */
export const exportOutsourceReceipt = async (params: MesWmOutsourceReceiptPageReqVO) => {
  return await request.download({ url: '/mes/wm/outsource-receipt/export-excel', params })
}
