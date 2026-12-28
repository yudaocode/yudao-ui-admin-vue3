import type { ThingModelDataSpecs, ThingModelPropertyDataSpecs } from '@/api/iot/thing-model'
import request from '@/config/axios'

/** IoT 设备影子属性对比 Response VO */
export interface IotDeviceShadowPropertyRespVO {
  identifier?: string // 标识符
  name?: string // 属性名称
  dataType?: string // 数据类型，参见 IotDataSpecsDataTypeEnum 枚举
  dataSpecs?: ThingModelDataSpecs // 数据定义
  dataSpecsList?: ThingModelPropertyDataSpecs[] // 数据定义列表
  desiredValue?: unknown // 期望值
  reportedValue?: unknown // 上报值
  desiredTime?: number // 期望更新时间（epoch 秒）
  reportedTime?: number // 上报更新时间（epoch 秒）
}

/** IoT 设备影子 Response VO */
export interface IotDeviceShadowRespVO {
  version?: number // 版本号
  shadowTime?: number // 最后更新时间（epoch 秒）
  status?: number // 影子状态，参见 CommonStatusEnum 枚举
  properties?: IotDeviceShadowPropertyRespVO[] // 属性对比列表
  desired?: Record<string, any> // 期望状态
  reported?: Record<string, any> // 上报状态
  metadata?: Record<string, any> // 元数据
}

/** IoT 设备影子更新期望状态 Request VO */
export interface IotDeviceShadowUpdateDesiredReqVO {
  deviceId: number // 设备编号
  desired: Record<string, any> // 期望状态
}

/** IoT 设备影子更新开关状态 Request VO */
export interface IotDeviceShadowUpdateStatusReqVO {
  deviceId: number // 设备编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 查询设备影子 */
export const getDeviceShadow = async (deviceId: number) => {
  return await request.get<IotDeviceShadowRespVO>({
    url: `/iot/device/shadow/get`,
    params: { deviceId }
  })
}

/** 更新设备影子期望状态 */
export const updateDeviceShadowDesired = async (data: IotDeviceShadowUpdateDesiredReqVO) => {
  return await request.put<boolean>({ url: `/iot/device/shadow/update-desired`, data })
}

/** 更新设备影子开关状态 */
export const updateDeviceShadowStatus = async (data: IotDeviceShadowUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: `/iot/device/shadow/update-status`, data })
}

/** 重置设备影子 */
export const resetDeviceShadow = async (deviceId: number) => {
  return await request.delete<boolean>({ url: `/iot/device/shadow/reset`, params: { deviceId } })
}
