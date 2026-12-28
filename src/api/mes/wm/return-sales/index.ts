import request from '@/config/axios'

/** MES 销售退货单分页 Request VO */
export interface MesWmReturnSalesPageReqVO extends PageParam {
  code?: string // 退货单编号
  name?: string // 退货单名称
  salesOrderCode?: string // 销售订单编号
  clientId?: number // 客户 ID
  status?: number // 状态
  returnDate?: string[] // 退货日期
}

/** MES 销售退货单新增/修改 Request VO */
export interface MesWmReturnSalesSaveReqVO {
  id?: number // 编号
  code: string // 退货单编号
  name: string // 退货单名称
  salesOrderCode?: string // 销售订单编号
  clientId: number // 客户 ID
  returnDate: Date // 退货日期
  returnReason: string // 退货原因
  remark?: string // 备注
}

/** MES 销售退货单 Response VO */
export interface MesWmReturnSalesRespVO {
  id: number // 编号
  code: string // 退货单编号
  name: string // 退货单名称
  salesOrderCode?: string // 销售订单编号
  clientId: number // 客户 ID
  clientCode?: string // 客户编码
  clientName?: string // 客户名称
  clientNickname?: string // 客户简称
  returnDate?: Date // 退货日期
  returnReason?: string // 退货原因
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询销售退货单分页 */
export const getReturnSalesPage = async (params: MesWmReturnSalesPageReqVO) => {
  return await request.get<PageResult<MesWmReturnSalesRespVO>>({
    url: '/mes/wm/return-sales/page',
    params
  })
}

/** 查询销售退货单 */
export const getReturnSales = async (id: number) => {
  return await request.get<MesWmReturnSalesRespVO | null>({
    url: '/mes/wm/return-sales/get?id=' + id
  })
}

/** 新增销售退货单 */
export const createReturnSales = async (data: MesWmReturnSalesSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-sales/create', data })
}

/** 更新销售退货单 */
export const updateReturnSales = async (data: MesWmReturnSalesSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales/update', data })
}

/** 删除销售退货单 */
export const deleteReturnSales = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-sales/delete?id=' + id })
}

/** 提交销售退货单 */
export const submitReturnSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales/submit?id=' + id })
}

/** 执行退货 */
export const finishReturnSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales/finish?id=' + id })
}

/** 执行上架 */
export const stockReturnSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales/stock?id=' + id })
}

/** 校验销售退货单每行明细数量之和是否等于退货数量 */
export const checkReturnSalesQuantity = async (id: number) => {
  return await request.get<boolean>({ url: '/mes/wm/return-sales/check-quantity?id=' + id })
}

/** 取消销售退货单 */
export const cancelReturnSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales/cancel?id=' + id })
}

/** 导出销售退货单 Excel */
export const exportReturnSales = async (params: MesWmReturnSalesPageReqVO) => {
  return await request.download({ url: '/mes/wm/return-sales/export-excel', params })
}
