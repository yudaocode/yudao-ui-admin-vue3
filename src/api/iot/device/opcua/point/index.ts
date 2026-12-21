import request from '@/config/axios'

/** IoT 设备 OPC UA 点位配置分页 Request VO */
export interface IotDeviceOpcUaPointPageReqVO extends PageParam {
  deviceId?: number // 设备编号
  nodeId?: string // NodeId（模糊匹配）
  collectMode?: number // 采集方式，参见 IotOpcUaCollectModeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 OPC UA 点位配置新增/修改 Request VO */
export interface IotDeviceOpcUaPointSaveReqVO {
  id?: number // 主键
  deviceId: number // 设备编号
  thingModelId: number // 物模型属性编号
  nodeId: string // NodeId
  collectMode: number // 采集方式，参见 IotOpcUaCollectModeEnum 枚举
  collectInterval: number // 采集间隔（毫秒）
  writable?: boolean // 是否可写（默认 false；物模型属性需要为读写）
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 OPC UA 点位配置 Response VO */
export interface IotDeviceOpcUaPointRespVO {
  id: number // 主键
  deviceId: number // 设备编号
  thingModelId: number // 物模型属性编号
  identifier?: string // 属性标识符（关联物模型；物模型失效时为空）
  name?: string // 属性名称（关联物模型；物模型失效时为空）
  thingModelValid?: boolean // 物模型属性是否有效（已删除或不再是属性时为 false）
  nodeId: string // NodeId
  collectMode: number // 采集方式，参见 IotOpcUaCollectModeEnum 枚举
  collectInterval: number // 采集间隔（毫秒）
  writable: boolean // 是否可写
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询设备 OPC UA 点位配置分页 */
export const getDeviceOpcUaPointPage = async (params: IotDeviceOpcUaPointPageReqVO) => {
  return await request.get<PageResult<IotDeviceOpcUaPointRespVO>>({
    url: `/iot/device-opc-ua-point/page`,
    params
  })
}

/** 查询设备 OPC UA 点位配置 */
export const getDeviceOpcUaPoint = async (id: number) => {
  return await request.get<IotDeviceOpcUaPointRespVO | null>({
    url: `/iot/device-opc-ua-point/get?id=${id}`
  })
}

/** 新增设备 OPC UA 点位配置 */
export const createDeviceOpcUaPoint = async (data: IotDeviceOpcUaPointSaveReqVO) => {
  return await request.post<number>({ url: `/iot/device-opc-ua-point/create`, data })
}

/** 更新设备 OPC UA 点位配置 */
export const updateDeviceOpcUaPoint = async (data: IotDeviceOpcUaPointSaveReqVO) => {
  return await request.put<boolean>({ url: `/iot/device-opc-ua-point/update`, data })
}

/** 删除设备 OPC UA 点位配置 */
export const deleteDeviceOpcUaPoint = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/device-opc-ua-point/delete?id=${id}` })
}
