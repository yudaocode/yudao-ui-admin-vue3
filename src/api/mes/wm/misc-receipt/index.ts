import request from '@/config/axios'

/** MES 杂项入库单分页 Request VO */
export interface MesWmMiscReceiptPageReqVO extends PageParam {
  code?: string // 入库单编码
  name?: string // 入库单名称
  type?: number // 杂项类型
  sourceDocCode?: string // 来源单据编号
  sourceDocType?: string // 来源单据类型
  status?: number // 状态
  receiptDate?: string[] // 入库日期
}

/** MES 杂项入库单新增/修改 Request VO */
export interface MesWmMiscReceiptSaveReqVO {
  id?: number // 编号
  code: string // 入库单编码
  name: string // 入库单名称
  type: number // 杂项类型
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceDocCode?: string // 来源单据编码
  receiptDate: string // 入库日期
  remark?: string // 备注
}

/** MES 杂项入库单 Response VO */
export interface MesWmMiscReceiptRespVO {
  id: number // 编号
  code?: string // 入库单编码
  name?: string // 入库单名称
  type?: number // 杂项类型
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据 ID
  sourceDocCode?: string // 来源单据编码
  receiptDate?: string // 入库日期
  status?: number // 状态
  remark?: string // 备注
  createTime?: string // 创建时间
}

/** 查询杂项入库单分页 */
export const getMiscReceiptPage = async (params: MesWmMiscReceiptPageReqVO) => {
  return await request.get<PageResult<MesWmMiscReceiptRespVO[]>>({
    url: '/mes/wm/misc-receipt/page',
    params
  })
}

/** 查询杂项入库单 */
export const getMiscReceipt = async (id: number) => {
  return await request.get<MesWmMiscReceiptRespVO>({ url: '/mes/wm/misc-receipt/get?id=' + id })
}

/** 新增杂项入库单 */
export const createMiscReceipt = async (data: MesWmMiscReceiptSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/misc-receipt/create', data })
}

/** 更新杂项入库单 */
export const updateMiscReceipt = async (data: MesWmMiscReceiptSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-receipt/update', data })
}

/** 删除杂项入库单 */
export const deleteMiscReceipt = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/misc-receipt/delete?id=' + id })
}

/** 提交审批 */
export const submitMiscReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-receipt/submit?id=' + id })
}

/** 执行入库 */
export const finishMiscReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-receipt/finish?id=' + id })
}

/** 取消杂项入库单 */
export const cancelMiscReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-receipt/cancel?id=' + id })
}

/** 导出杂项入库单 Excel */
export const exportMiscReceipt = async (params: MesWmMiscReceiptPageReqVO) => {
  return await request.download({ url: '/mes/wm/misc-receipt/export-excel', params })
}
