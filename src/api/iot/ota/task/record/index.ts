import request from '@/config/axios'

/** IoT OTA 升级记录分页 Request VO */
export interface IotOtaTaskRecordPageReqVO extends PageParam {
  taskId?: number // 升级任务编号
  status?: number // 升级记录状态，参见 IotOtaTaskRecordStatusEnum 枚举
}

/** IoT OTA 升级任务记录 Response VO */
export interface IotOtaTaskRecordRespVO {
  id: number // 编号
  firmwareId: number // 固件编号
  taskId: number // 任务编号
  deviceId: number // 设备编号
  deviceName?: string // 设备名称
  fromFirmwareId?: number // 来源的固件编号
  fromFirmwareVersion?: string // 来源固件版本
  status: number // 升级状态，参见 IotOtaTaskRecordStatusEnum 枚举
  progress: number // 升级进度，百分比
  description?: string // 升级进度描述
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 查询 OTA 升级记录状态统计 */
export const getOtaTaskRecordStatusStatistics = async (firmwareId?: number, taskId?: number) => {
  const params: { firmwareId?: number; taskId?: number } = {}
  if (firmwareId) {
    params.firmwareId = firmwareId
  }
  if (taskId) {
    params.taskId = taskId
  }
  return await request.get<Record<string, number>>({
    url: `/iot/ota/task/record/get-status-statistics`,
    params
  })
}

/** 查询 OTA 升级记录分页 */
export const getOtaTaskRecordPage = async (params: IotOtaTaskRecordPageReqVO) => {
  return await request.get<PageResult<IotOtaTaskRecordRespVO>>({
    url: `/iot/ota/task/record/page`,
    params
  })
}

/** 取消 OTA 升级记录 */
export const cancelOtaTaskRecord = async (id: number) => {
  return await request.put<boolean>({ url: `/iot/ota/task/record/cancel?id=` + id })
}
