import request from '@/config/axios'

/** IoT 设备 Modbus 点位配置分页 Request VO */
export interface IotDeviceModbusPointPageReqVO extends PageParam {
  deviceId?: number // 设备编号
  identifier?: string // 属性标识符
  name?: string // 属性名称
  functionCode?: number // Modbus 功能码，参见 IotModbusFunctionCodeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 Modbus 点位配置新增/修改 Request VO */
export interface IotDeviceModbusPointSaveReqVO {
  id?: number // 主键
  deviceId: number // 设备编号
  thingModelId: number // 物模型属性编号
  functionCode: number // Modbus 功能码，参见 IotModbusFunctionCodeEnum 枚举
  registerAddress: number // 寄存器起始地址
  registerCount?: number // 寄存器数量
  bitIndex?: number // 位索引（0-15，0 为最低位；仅 FC03/FC04、BOOLEAN、1 个寄存器的点位；为空表示整个寄存器）
  byteOrder: string // 字节序，参见 IotModbusByteOrderEnum 枚举
  rawDataType: string // 原始数据类型，参见 IotModbusRawDataTypeEnum 枚举
  scale?: number // 缩放因子
  pollInterval?: number // 轮询间隔（毫秒）
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 Modbus 点位配置 Response VO */
export interface IotDeviceModbusPointRespVO {
  id: number // 主键
  deviceId: number // 设备编号
  thingModelId: number // 物模型属性编号
  identifier: string // 属性标识符
  name: string // 属性名称
  functionCode: number // Modbus 功能码，参见 IotModbusFunctionCodeEnum 枚举
  registerAddress: number // 寄存器起始地址
  registerCount: number // 寄存器数量
  bitIndex?: number // 位索引（0-15，0 为最低位）
  byteOrder: string // 字节序，参见 IotModbusByteOrderEnum 枚举
  rawDataType: string // 原始数据类型，参见 IotModbusRawDataTypeEnum 枚举
  scale: number // 缩放因子
  pollInterval: number // 轮询间隔（毫秒）
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询设备 Modbus 点位配置分页 */
export const getDeviceModbusPointPage = async (params: IotDeviceModbusPointPageReqVO) => {
  return await request.get<PageResult<IotDeviceModbusPointRespVO[]>>({
    url: `/iot/device-modbus-point/page`,
    params
  })
}

/** 查询设备 Modbus 点位配置 */
export const getDeviceModbusPoint = async (id: number) => {
  return await request.get<IotDeviceModbusPointRespVO>({
    url: `/iot/device-modbus-point/get?id=${id}`
  })
}

/** 新增设备 Modbus 点位配置 */
export const createDeviceModbusPoint = async (data: IotDeviceModbusPointSaveReqVO) => {
  return await request.post<number>({ url: `/iot/device-modbus-point/create`, data })
}

/** 更新设备 Modbus 点位配置 */
export const updateDeviceModbusPoint = async (data: IotDeviceModbusPointSaveReqVO) => {
  return await request.put<boolean>({ url: `/iot/device-modbus-point/update`, data })
}

/** 删除设备 Modbus 点位配置 */
export const deleteDeviceModbusPoint = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/device-modbus-point/delete?id=${id}` })
}
