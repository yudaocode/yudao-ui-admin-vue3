import request from '@/config/axios'

/** IoT 统计 - 统计摘要 Response VO */
export interface IotStatisticsSummaryRespVO {
  productCategoryCount: number // 品类数量
  productCount: number // 产品数量
  deviceCount: number // 设备数量
  deviceMessageCount: number // 上报数量
  productCategoryTodayCount: number // 今日新增品类数量
  productTodayCount: number // 今日新增产品数量
  deviceTodayCount: number // 今日新增设备数量
  deviceMessageTodayCount: number // 今日新增上报数量
  deviceOnlineCount: number // 在线数量
  deviceOfflineCount: number // 离线数量
  deviceInactiveCount: number // 待激活设备数量
  productCategoryDeviceCounts: Record<string, number> // 按品类统计的设备数量
}

/** IoT 统计 - 设备消息数量统计（按日期）Response VO */
export interface IotStatisticsDeviceMessageSummaryByDateRespVO {
  time: string // 时间轴
  upstreamCount: number // 上行消息数量
  downstreamCount: number // 下行消息数量
}

/** IoT 统计 - 设备消息统计 Request VO */
export interface IotStatisticsDeviceMessageReqVO {
  interval: number // 时间间隔类型，参见 DateIntervalEnum 枚举
  times?: string[] // 时间范围
}

/** 设备位置数据 VO */
export interface DeviceLocationRespVO {
  id: number // 设备编号
  deviceName: string // 设备名称
  nickname?: string // 设备备注名称
  productName?: string // 产品名称
  state: number // 设备状态
  longitude: number // 经度
  latitude: number // 纬度
}

/** 查询全局的数据统计 */
export const getStatisticsSummary = async () => {
  return await request.get<IotStatisticsSummaryRespVO>({ url: `/iot/statistics/get-summary` })
}

/** 查询设备消息的数据统计 */
export const getDeviceMessageSummaryByDate = async (params: IotStatisticsDeviceMessageReqVO) => {
  return await request.get<IotStatisticsDeviceMessageSummaryByDateRespVO[]>({
    url: `/iot/statistics/get-device-message-summary-by-date`,
    params
  })
}
