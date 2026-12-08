import request from '@/config/axios'

/** 快递公司分页 Request VO */
export interface DeliveryExpressPageReqVO extends PageParam {
  code?: string // 快递公司编码
  name?: string // 快递公司名称
  status?: number // 状态（0正常 1停用）
  createTime?: string[] // 创建时间
}

/** 快递公司 Response VO */
export interface DeliveryExpressRespVO {
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
  id: number // 编号
  createTime: Date // 创建时间
}

/** 快递公司精简信息 Response VO */
export interface DeliveryExpressSimpleRespVO {
  id: number // 编号
  name: string // 快递公司名称
}

/** 快递公司创建 Request VO */
export interface DeliveryExpressCreateReqVO {
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
}

/** 快递公司更新 Request VO */
export interface DeliveryExpressUpdateReqVO {
  code: string // 快递公司编码
  name: string // 快递公司名称
  logo?: string // 快递公司logo
  sort: number // 排序
  status: number // 状态
  id: number // 编号
}

/** 快递公司 Excel 导出 Request VO */
export interface DeliveryExpressExportReqVO {
  code?: string // 快递公司编码
  name?: string // 快递公司名称
  status?: number // 状态（0正常 1停用）
  createTime?: string[] // 创建时间
}

/** 获得快递公司分页 */
export const getDeliveryExpressPage = async (params: DeliveryExpressPageReqVO) => {
  return await request.get<PageResult<DeliveryExpressRespVO[]>>({
    url: '/trade/delivery/express/page',
    params
  })
}

/** 获得快递公司 */
export const getDeliveryExpress = async (id: number) => {
  return await request.get<DeliveryExpressRespVO>({ url: '/trade/delivery/express/get?id=' + id })
}

/** 获取快递公司精简信息列表 */
export const getSimpleDeliveryExpressList = async () => {
  return await request.get<DeliveryExpressSimpleRespVO[]>({
    url: '/trade/delivery/express/list-all-simple'
  })
}

/** 创建快递公司 */
export const createDeliveryExpress = async (data: DeliveryExpressCreateReqVO) => {
  return await request.post<number>({ url: '/trade/delivery/express/create', data })
}

/** 更新快递公司 */
export const updateDeliveryExpress = async (data: DeliveryExpressUpdateReqVO) => {
  return await request.put<boolean>({ url: '/trade/delivery/express/update', data })
}

/** 删除快递公司 */
export const deleteDeliveryExpress = async (id: number) => {
  return await request.delete<boolean>({ url: '/trade/delivery/express/delete?id=' + id })
}

/** 导出快递公司 Excel */
export const exportDeliveryExpressExcel = async (params: DeliveryExpressExportReqVO) => {
  return await request.download({ url: '/trade/delivery/express/export-excel', params })
}
