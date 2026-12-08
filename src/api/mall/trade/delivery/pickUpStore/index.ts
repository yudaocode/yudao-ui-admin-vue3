import request from '@/config/axios'
import type { UserSimpleRespVO } from '@/api/system/user'

/** 自提门店分页 Request VO */
export interface DeliveryPickUpStorePageReqVO extends PageParam {
  name?: string // 门店名称
  phone?: string // 门店手机
  areaId?: number // 区域编号
  status?: number // 门店状态
  createTime?: string[] // 创建时间
}

/** 自提门店 Response VO */
export interface DeliveryPickUpStoreRespVO {
  name: string // 门店名称
  introduction?: string // 门店简介
  phone: string // 门店手机
  areaId: number // 区域编号
  detailAddress: string // 门店详细地址
  logo: string // 门店 logo
  openingTime: string // 营业开始时间
  closingTime: string // 营业结束时间
  latitude: number // 纬度
  longitude: number // 经度
  status: number // 门店状态
  id: number // 编号
  createTime: Date // 创建时间
  areaName?: string // 地区名称
  verifyUsers: UserSimpleRespVO[] // 核销用户数组
}

/** 自提门店精简信息 Response VO */
export interface DeliveryPickUpStoreSimpleRespVO {
  id: number // 编号
  name: string // 门店名称
  phone: string // 门店手机
  areaId: number // 区域编号
  areaName: string // 区域名称
  detailAddress: string // 门店详细地址
  verifyUserIds: number[] // 绑定用户编号组数
}

/** 自提门店创建 Request VO */
export interface DeliveryPickUpStoreCreateReqVO {
  name: string // 门店名称
  introduction?: string // 门店简介
  phone: string // 门店手机
  areaId: number // 区域编号
  detailAddress: string // 门店详细地址
  logo: string // 门店 logo
  openingTime: string // 营业开始时间
  closingTime: string // 营业结束时间
  latitude: number // 纬度
  longitude: number // 经度
  status: number // 门店状态
}

/** 自提门店更新 Request VO */
export interface DeliveryPickUpStoreUpdateReqVO {
  name: string // 门店名称
  introduction?: string // 门店简介
  phone: string // 门店手机
  areaId: number // 区域编号
  detailAddress: string // 门店详细地址
  logo: string // 门店 logo
  openingTime: string // 营业开始时间
  closingTime: string // 营业结束时间
  latitude: number // 纬度
  longitude: number // 经度
  status: number // 门店状态
  id: number // 编号
}

/** 自提门店绑定核销人 Request VO */
export interface DeliveryPickUpBindReqVO {
  id: number // 编号
  verifyUserIds: number[] // 绑定用户编号组数
}

/** 获得自提门店分页 */
export const getDeliveryPickUpStorePage = async (params: DeliveryPickUpStorePageReqVO) => {
  return await request.get<PageResult<DeliveryPickUpStoreRespVO[]>>({
    url: '/trade/delivery/pick-up-store/page',
    params
  })
}

/** 获得自提门店 */
export const getDeliveryPickUpStore = async (id: number) => {
  return await request.get<DeliveryPickUpStoreRespVO>({
    url: '/trade/delivery/pick-up-store/get?id=' + id
  })
}

/** 获得自提门店精简信息列表 */
export const getSimpleDeliveryPickUpStoreList = async () => {
  return await request.get<DeliveryPickUpStoreSimpleRespVO[]>({
    url: '/trade/delivery/pick-up-store/simple-list'
  })
}

/** 创建自提门店 */
export const createDeliveryPickUpStore = async (data: DeliveryPickUpStoreCreateReqVO) => {
  return await request.post<number>({ url: '/trade/delivery/pick-up-store/create', data })
}

/** 更新自提门店 */
export const updateDeliveryPickUpStore = async (data: DeliveryPickUpStoreUpdateReqVO) => {
  return await request.put<boolean>({ url: '/trade/delivery/pick-up-store/update', data })
}

/** 删除自提门店 */
export const deleteDeliveryPickUpStore = async (id: number) => {
  return await request.delete<boolean>({ url: '/trade/delivery/pick-up-store/delete?id=' + id })
}

/** 绑定自提店员 */
export const bindDeliveryPickUpStore = async (data: DeliveryPickUpBindReqVO) => {
  return await request.post<boolean>({ url: '/trade/delivery/pick-up-store/bind', data })
}
