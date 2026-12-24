import request from '@/config/axios'

/** IoT 设备分组分页 Request VO */
export interface IotDeviceGroupPageReqVO extends PageParam {
  name?: string // 分组名字
  createTime?: string[] // 创建时间
}

/** IoT 设备分组新增/修改 Request VO */
export interface IotDeviceGroupSaveReqVO {
  id?: number // 分组 ID
  name: string // 分组名字
  status: number // 分组状态，参见 CommonStatusEnum 枚举
  description?: string // 分组描述
}

/** IoT 设备分组 Response VO */
export interface IotDeviceGroupRespVO {
  id: number // 分组 ID
  name: string // 分组名字
  status: number // 分组状态，参见 CommonStatusEnum 枚举
  description?: string // 分组描述
  createTime: Date // 创建时间
  deviceCount: number // 设备数量
}

/** 查询设备分组分页 */
export const getDeviceGroupPage = async (params: IotDeviceGroupPageReqVO) => {
  return await request.get<PageResult<IotDeviceGroupRespVO>>({
    url: `/iot/device-group/page`,
    params
  })
}

/** 查询设备分组 */
export const getDeviceGroup = async (id: number) => {
  return await request.get<IotDeviceGroupRespVO>({ url: `/iot/device-group/get?id=` + id })
}

/** 新增设备分组 */
export const createDeviceGroup = async (data: IotDeviceGroupSaveReqVO) => {
  return await request.post<number>({ url: `/iot/device-group/create`, data })
}

/** 更新设备分组 */
export const updateDeviceGroup = async (data: IotDeviceGroupSaveReqVO) => {
  return await request.put<boolean>({ url: `/iot/device-group/update`, data })
}

/** 删除设备分组 */
export const deleteDeviceGroup = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/device-group/delete?id=` + id })
}

/** 查询设备分组精简列表 */
export const getSimpleDeviceGroupList = async (status?: number) => {
  return await request.get<IotDeviceGroupRespVO[]>({
    url: `/iot/device-group/simple-list`,
    params: { status }
  })
}
