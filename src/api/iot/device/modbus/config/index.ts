import request from '@/config/axios'

/** IoT 设备 Modbus 连接配置新增/修改 Request VO */
export interface IotDeviceModbusConfigSaveReqVO {
  deviceId: number // 设备编号
  ip?: string // Modbus 服务器 IP 地址
  port?: number // Modbus 端口
  slaveId: number // 从站地址
  timeout?: number // 连接超时时间（毫秒）
  retryInterval?: number // 重试间隔（毫秒）
  mode?: number // 工作模式，参见 IotModbusModeEnum 枚举
  frameFormat?: number // 数据帧格式，参见 IotModbusFrameFormatEnum 枚举
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 Modbus 连接配置 Response VO */
export interface IotDeviceModbusConfigRespVO {
  id: number // 主键
  deviceId: number // 设备编号
  deviceName?: string // 设备名称
  ip: string // Modbus 服务器 IP 地址
  port: number // Modbus 端口
  slaveId: number // 从站地址
  timeout?: number // 连接超时时间（毫秒）
  retryInterval?: number // 重试间隔（毫秒）
  mode?: number // 工作模式，参见 IotModbusModeEnum 枚举
  frameFormat?: number // 数据帧格式，参见 IotModbusFrameFormatEnum 枚举
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询设备 Modbus 连接配置 */
export const getDeviceModbusConfig = async (deviceId: number) => {
  return await request.get<IotDeviceModbusConfigRespVO>({
    url: `/iot/device-modbus-config/get`,
    params: { deviceId }
  })
}

/** 保存设备 Modbus 连接配置 */
export const saveDeviceModbusConfig = async (data: IotDeviceModbusConfigSaveReqVO) => {
  return await request.post<boolean>({ url: `/iot/device-modbus-config/save`, data })
}
