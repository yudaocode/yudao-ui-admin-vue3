import request from '@/config/axios'

/** IoT OTA 升级任务分页 Request VO */
export interface IotOtaTaskPageReqVO extends PageParam {
  name?: string // 任务名称
  firmwareId?: number // 固件编号
}

/** IoT OTA 升级任务创建 Request VO */
export interface IotOtaTaskCreateReqVO {
  name: string // 任务名称
  description?: string // 任务描述
  firmwareId: number // 固件编号
  deviceScope: number // 升级范围，参见 IotOtaTaskDeviceScopeEnum 枚举
  deviceIds?: number[] // 选中的设备编号数组（升级范围为指定设备时必填）
}

/** IoT OTA 升级任务 Response VO */
export interface IotOtaTaskRespVO {
  id: number // 任务编号
  name: string // 任务名称
  description?: string // 任务描述
  firmwareId: number // 固件编号
  status: number // 任务状态，参见 IotOtaTaskStatusEnum 枚举
  deviceScope: number // 升级范围，参见 IotOtaTaskDeviceScopeEnum 枚举
  deviceTotalCount: number // 设备总数量
  deviceSuccessCount: number // 设备成功数量
  createTime: Date // 创建时间
}

/** 查询 OTA 升级任务分页 */
export const getOtaTaskPage = async (params: IotOtaTaskPageReqVO) => {
  return await request.get<PageResult<IotOtaTaskRespVO[]>>({ url: `/iot/ota/task/page`, params })
}

/** 查询 OTA 升级任务 */
export const getOtaTask = async (id: number) => {
  return await request.get<IotOtaTaskRespVO>({ url: `/iot/ota/task/get?id=` + id })
}

/** 新增 OTA 升级任务 */
export const createOtaTask = async (data: IotOtaTaskCreateReqVO) => {
  return await request.post<number>({ url: `/iot/ota/task/create`, data })
}

/** 取消 OTA 升级任务 */
export const cancelOtaTask = async (id: number) => {
  return await request.post<boolean>({ url: `/iot/ota/task/cancel?id=` + id })
}
