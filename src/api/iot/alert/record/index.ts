import request from '@/config/axios'

/** IoT 告警记录分页 Request VO */
export interface IotAlertRecordPageReqVO extends PageParam {
  configId?: number // 告警配置编号
  configLevel?: number // 告警级别，参见 iot_alert_level 字典
  productId?: number // 产品编号
  deviceId?: number // 设备编号
  processStatus?: boolean // 是否处理
  createTime?: string[] // 创建时间
}

/** IoT 告警记录处理 Request VO */
export interface IotAlertRecordProcessReqVO {
  id: number // 记录编号
  processRemark?: string // 处理结果（备注）
}

/** IoT 告警记录 Response VO */
export interface IotAlertRecordRespVO {
  id: number // 记录编号
  configId: number // 告警配置编号
  configName: string // 告警名称
  configLevel: number // 告警级别，参见 iot_alert_level 字典
  productId?: number // 产品编号
  deviceId?: number // 设备编号
  deviceMessage?: any // 触发的设备消息
  processStatus: boolean // 是否处理
  processRemark?: string // 处理结果（备注）
  createTime: Date // 创建时间
}

/** 查询告警记录分页 */
export const getAlertRecordPage = async (params: IotAlertRecordPageReqVO) => {
  return await request.get<PageResult<IotAlertRecordRespVO[]>>({
    url: `/iot/alert-record/page`,
    params
  })
}

/** 查询告警记录 */
export const getAlertRecord = async (id: number) => {
  return await request.get<IotAlertRecordRespVO>({ url: `/iot/alert-record/get?id=` + id })
}

/** 处理告警记录 */
export const processAlertRecord = async (id: number, processRemark?: string) => {
  const data: IotAlertRecordProcessReqVO = { id, processRemark }
  return await request.put<boolean>({ url: `/iot/alert-record/process`, data })
}
