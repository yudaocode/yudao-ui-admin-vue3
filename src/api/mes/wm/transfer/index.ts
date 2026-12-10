import request from '@/config/axios'

/** MES 转移单分页 Request VO */
export interface MesWmTransferPageReqVO extends PageParam {
  code?: string // 转移单编号
  name?: string // 转移单名称
  type?: number // 转移单类型
  status?: number // 单据状态
}

/** MES 转移单 Save Request VO */
export interface MesWmTransferSaveReqVO {
  id?: number // 编号
  code: string // 转移单编号
  name: string // 转移单名称
  type: number // 转移单类型
  deliveryFlag: boolean // 是否配送
  recipientName?: string // 收货人
  recipientTelephone?: string // 联系方式
  destinationAddress?: string // 目的地
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
  transferDate: string // 转移日期
  remark?: string // 备注
}

/** MES 转移单 Response VO */
export interface MesWmTransferRespVO {
  id: number // 编号
  code?: string // 转移单编号
  name?: string // 转移单名称
  type?: number // 转移单类型
  deliveryFlag?: boolean // 是否配送
  recipientName?: string // 收货人
  recipientTelephone?: string // 联系方式
  destinationAddress?: string // 目的地
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
  confirmFlag?: boolean // 是否已确认
  transferDate?: string // 转移日期
  status?: number // 单据状态
  remark?: string // 备注
}

/** 查询转移单分页 */
export const getTransferPage = async (params: MesWmTransferPageReqVO) => {
  return await request.get<PageResult<MesWmTransferRespVO[]>>({
    url: '/mes/wm/transfer/page',
    params
  })
}

/** 查询转移单 */
export const getTransfer = async (id: number) => {
  return await request.get<MesWmTransferRespVO>({ url: '/mes/wm/transfer/get?id=' + id })
}

/** 新增转移单 */
export const createTransfer = async (data: MesWmTransferSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/transfer/create', data })
}

/** 更新转移单 */
export const updateTransfer = async (data: MesWmTransferSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer/update', data })
}

/** 删除转移单 */
export const deleteTransfer = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/transfer/delete?id=' + id })
}

/** 提交转移单 */
export const submitTransfer = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer/submit?id=' + id })
}

/** 确认转移单 */
export const confirmTransfer = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer/confirm?id=' + id })
}

/** 执行上架 */
export const stockTransfer = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer/stock?id=' + id })
}

/** 完成转移单 */
export const finishTransfer = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer/finish?id=' + id })
}

/** 取消转移单 */
export const cancelTransfer = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/transfer/cancel?id=' + id })
}

/** 导出转移单 Excel */
export const exportTransfer = async (params: MesWmTransferPageReqVO) => {
  return await request.download({ url: '/mes/wm/transfer/export-excel', params })
}
