import request from '@/config/axios'

/** MES 供应商退货单分页 Request VO */
export interface MesWmReturnVendorPageReqVO extends PageParam {
  code?: string // 退货单编号
  name?: string // 退货单名称
  purchaseOrderCode?: string // 采购订单编号
  vendorId?: number // 供应商 ID
}

/** MES 供应商退货单新增/修改 Request VO */
export interface MesWmReturnVendorSaveReqVO {
  id?: number // 编号
  code: string // 退货单编号
  name: string // 退货单名称
  purchaseOrderCode?: string // 采购订单编号
  vendorId: number // 供应商 ID
  returnDate: string // 退货日期
  returnReason?: string // 退货原因
  transportCode?: string // 物流单号
  transportTelephone?: string // 物流联系电话
  remark?: string // 备注
}

/** MES 供应商退货单 Response VO */
export interface MesWmReturnVendorRespVO {
  id: number // 编号
  code: string // 退货单编号
  name: string // 退货单名称
  purchaseOrderCode?: string // 采购订单编号
  vendorId: number // 供应商 ID
  vendorCode?: string // 供应商编码
  vendorName?: string // 供应商名称
  vendorNickname?: string // 供应商简称
  returnDate?: string // 退货日期
  returnReason?: string // 退货原因
  transportCode?: string // 物流单号
  transportTelephone?: string // 物流联系电话
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询供应商退货单分页 */
export const getReturnVendorPage = async (params: MesWmReturnVendorPageReqVO) => {
  return await request.get<PageResult<MesWmReturnVendorRespVO[]>>({ url: '/mes/wm/return-vendor/page', params })
}

/** 查询供应商退货单详情 */
export const getReturnVendor = async (id: number) => {
  return await request.get<MesWmReturnVendorRespVO>({ url: '/mes/wm/return-vendor/get?id=' + id })
}

/** 新增供应商退货单 */
export const createReturnVendor = async (data: MesWmReturnVendorSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-vendor/create', data })
}

/** 修改供应商退货单 */
export const updateReturnVendor = async (data: MesWmReturnVendorSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-vendor/update', data })
}

/** 删除供应商退货单 */
export const deleteReturnVendor = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-vendor/delete?id=' + id })
}

/** 提交供应商退货单 */
export const submitReturnVendor = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-vendor/submit?id=' + id })
}

/** 执行拣货 */
export const stockReturnVendor = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-vendor/stock?id=' + id })
}

/** 取消供应商退货单 */
export const cancelReturnVendor = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-vendor/cancel?id=' + id })
}

/** 完成供应商退货单（执行退货） */
export const finishReturnVendor = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-vendor/finish?id=' + id })
}

/** 校验供应商退货单数量（每行明细数量之和是否等于行退货数量） */
export const checkReturnVendorQuantity = async (id: number) => {
  return await request.get<boolean>({ url: '/mes/wm/return-vendor/check-quantity?id=' + id })
}

/** 导出供应商退货单 Excel */
export const exportReturnVendor = async (params: MesWmReturnVendorPageReqVO) => {
  return await request.download({ url: '/mes/wm/return-vendor/export-excel', params })
}
