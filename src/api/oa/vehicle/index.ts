import request from '@/config/axios'

/** 车辆 Response VO */
export interface OaVehicleRespVO {
  id?: number // 编号
  no?: string // 车牌号
  name?: string // 车辆名称
  deptId?: number // 所属部门编号
  deptName?: string // 所属部门名称
  type?: string // 车型
  category?: string // 车辆分类，字典 oa_vehicle_category
  brandModel?: string // 品牌型号
  seatCount?: number // 座位数
  barePrice?: number // 裸车价格（元）
  compulsoryInsuranceExpireTime?: Date | string // 交强险到期时间
  commercialInsuranceExpireTime?: Date | string // 商业险到期时间
  inspectionExpireTime?: Date | string // 年检到期时间
  picUrl?: string // 车辆照片 URL
  status?: number // 车辆台账状态，字典 oa_vehicle_status
  sort?: number // 显示顺序
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 车辆新增/修改 Request VO */
export interface OaVehicleSaveReqVO {
  id?: number // 编号
  no?: string // 车牌号
  name?: string // 车辆名称
  deptId?: number // 所属部门编号
  type?: string // 车型
  category?: string // 车辆分类，字典 oa_vehicle_category
  brandModel?: string // 品牌型号
  seatCount?: number // 座位数
  barePrice?: number // 裸车价格（元）
  compulsoryInsuranceExpireTime?: Date | string // 交强险到期时间
  commercialInsuranceExpireTime?: Date | string // 商业险到期时间
  inspectionExpireTime?: Date | string // 年检到期时间
  picUrl?: string // 车辆照片 URL
  status?: number // 车辆状态，参见 OaVehicleStatusEnum 枚举
  sort?: number // 显示顺序
  remark?: string // 备注
}

/** 车辆分页 Request VO */
export interface OaVehiclePageReqVO extends PageParam {
  no?: string // 车牌号
  name?: string // 车辆名称
  deptId?: number // 所属部门编号
  category?: string // 分类
  status?: number // 状态
  type?: string // 车型
  brandModel?: string // 品牌型号
  compulsoryInsuranceExpireTime?: string[] // 交强险到期时间
  commercialInsuranceExpireTime?: string[] // 商业险到期时间
  inspectionExpireTime?: string[] // 年检到期时间
}

/** 查询车辆分页 */
export const getVehiclePage = (params: OaVehiclePageReqVO) => {
  return request.get<PageResult<OaVehicleRespVO>>({ url: '/oa/vehicle/page', params })
}

/** 查询车辆详情 */
export const getVehicle = (id: number) => {
  return request.get<OaVehicleRespVO>({ url: '/oa/vehicle/get', params: { id } })
}

/** 新增车辆 */
export const createVehicle = (data: OaVehicleSaveReqVO) => {
  return request.post<number>({ url: '/oa/vehicle/create', data })
}

/** 更新车辆 */
export const updateVehicle = (data: OaVehicleSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/vehicle/update', data })
}

/** 删除车辆 */
export const deleteVehicle = (id: number) => {
  return request.delete<boolean>({ url: '/oa/vehicle/delete', params: { id } })
}
