// ========== IoT ==========

/** IoT 设备状态枚举 */
export enum DeviceStateEnum {
  INACTIVE = 0, // 未激活
  ONLINE = 1, // 在线
  OFFLINE = 2 // 离线
}

/** IoT 产品状态枚举 */
export enum ProductStatusEnum {
  UNPUBLISHED = 0, // 未发布
  PUBLISHED = 1 // 已发布
}

/** IoT 产品物模型类型枚举类 */
export const IoTThingModelTypeEnum = {
  PROPERTY: 1, // 属性
  SERVICE: 2, // 服务
  EVENT: 3 // 事件
} as const

/** IoT 设备消息的方法枚举 */
export const IotDeviceMessageMethodEnum = {
  // ========== 设备状态 ==========
  STATE_UPDATE: {
    method: 'thing.state.update',
    name: '设备状态更新',
    upstream: true
  },

  // ========== 拓扑管理 ==========
  TOPO_ADD: {
    method: 'thing.topo.add',
    name: '添加拓扑关系',
    upstream: true
  },
  TOPO_DELETE: {
    method: 'thing.topo.delete',
    name: '删除拓扑关系',
    upstream: true
  },
  TOPO_GET: {
    method: 'thing.topo.get',
    name: '获取拓扑关系',
    upstream: true
  },
  TOPO_CHANGE: {
    method: 'thing.topo.change',
    name: '拓扑关系变更通知',
    upstream: false
  },

  // ========== 设备注册 ==========
  DEVICE_REGISTER: {
    method: 'thing.auth.register',
    name: '设备动态注册',
    upstream: true
  },
  SUB_DEVICE_REGISTER: {
    method: 'thing.auth.register.sub',
    name: '子设备动态注册',
    upstream: true
  },

  // ========== 设备属性 ==========
  PROPERTY_POST: {
    method: 'thing.property.post',
    name: '属性上报',
    upstream: true
  },
  PROPERTY_SET: {
    method: 'thing.property.set',
    name: '属性设置',
    upstream: false
  },
  PROPERTY_PACK_POST: {
    method: 'thing.event.property.pack.post',
    name: '批量上报（属性 + 事件 + 子设备）',
    upstream: true
  },

  // ========== 设备事件 ==========
  EVENT_POST: {
    method: 'thing.event.post',
    name: '事件上报',
    upstream: true
  },

  // ========== 服务调用 ==========
  SERVICE_INVOKE: {
    method: 'thing.service.invoke',
    name: '服务调用',
    upstream: false
  },

  // ========== 设备配置 ==========
  CONFIG_PUSH: {
    method: 'thing.config.push',
    name: '配置推送',
    upstream: false
  },

  // ========== OTA 固件 ==========
  OTA_UPGRADE: {
    method: 'thing.ota.upgrade',
    name: 'OTA 固件信息推送',
    upstream: false
  },
  OTA_PROGRESS: {
    method: 'thing.ota.progress',
    name: 'OTA 升级进度上报',
    upstream: true
  },

  // ========== 设备影子 ==========
  SHADOW_UPDATE: {
    method: 'thing.shadow.update',
    name: '设备影子更新',
    upstream: true
  },

  // ========== 透传 ==========
  RAW_POST: {
    method: 'thing.raw.post',
    name: '透传上报',
    upstream: true
  },
  RAW_PUSH: {
    method: 'thing.raw.push',
    name: '透传下发',
    upstream: false
  }
}

// IoT 产品物模型服务调用方式枚举
export const IoTThingModelServiceCallTypeEnum = {
  ASYNC: {
    label: '异步',
    value: 'async'
  },
  SYNC: {
    label: '同步',
    value: 'sync'
  }
} as const

// IoT 产品物模型事件类型枚举
export const IoTThingModelEventTypeEnum = {
  INFO: {
    label: '信息',
    value: 'info'
  },
  ALERT: {
    label: '告警',
    value: 'alert'
  },
  ERROR: {
    label: '故障',
    value: 'error'
  }
} as const

// IoT 产品物模型访问模式枚举类
export const IoTThingModelAccessModeEnum = {
  READ_WRITE: {
    label: '读写',
    value: 'rw'
  },
  READ_ONLY: {
    label: '只读',
    value: 'r'
  },
  WRITE_ONLY: {
    label: '只写',
    value: 'w'
  }
} as const

/** 属性值的数据类型 */
export const IoTDataSpecsDataTypeEnum = {
  INT: 'int',
  FLOAT: 'float',
  DOUBLE: 'double',
  ENUM: 'enum',
  BOOL: 'bool',
  TEXT: 'text',
  DATE: 'date',
  STRUCT: 'struct',
  ARRAY: 'array'
} as const

// IoT OTA 升级记录状态枚举
export const IoTOtaTaskRecordStatusEnum = {
  PENDING: {
    label: '待推送',
    value: 0
  },
  PUSHED: {
    label: '已推送',
    value: 10
  },
  UPGRADING: {
    label: '升级中',
    value: 20
  },
  SUCCESS: {
    label: '升级成功',
    value: 30
  },
  FAILURE: {
    label: '升级失败',
    value: 40
  },
  CANCELED: {
    label: '升级取消',
    value: 50
  }
} as const

// ========== 场景联动规则相关常量 ==========

/** IoT 场景联动触发器类型枚举 */
export const IotRuleSceneTriggerTypeEnum = {
  DEVICE_STATE_UPDATE: 1, // 设备上下线变更
  DEVICE_PROPERTY_POST: 2, // 物模型属性上报
  DEVICE_EVENT_POST: 3, // 设备事件上报
  DEVICE_SERVICE_INVOKE: 4, // 设备服务调用
  TIMER: 100 // 定时触发
} as const

/** 触发器类型选项配置 */
export const triggerTypeOptions = [
  {
    value: IotRuleSceneTriggerTypeEnum.DEVICE_STATE_UPDATE,
    label: '设备状态变更'
  },
  {
    value: IotRuleSceneTriggerTypeEnum.DEVICE_PROPERTY_POST,
    label: '设备属性上报'
  },
  {
    value: IotRuleSceneTriggerTypeEnum.DEVICE_EVENT_POST,
    label: '设备事件上报'
  },
  {
    value: IotRuleSceneTriggerTypeEnum.DEVICE_SERVICE_INVOKE,
    label: '设备服务调用'
  },
  {
    value: IotRuleSceneTriggerTypeEnum.TIMER,
    label: '定时触发'
  }
]

// ========== 场景联动规则执行器相关常量 ==========

/** IoT 场景联动执行器类型枚举 */
export const IotRuleSceneActionTypeEnum = {
  DEVICE_PROPERTY_SET: 1, // 设备属性设置
  DEVICE_SERVICE_INVOKE: 2, // 设备服务调用
  ALERT_TRIGGER: 100, // 告警触发
  ALERT_RECOVER: 101 // 告警恢复
} as const

/** IoT 场景联动触发条件类型枚举 */
export const IotRuleSceneTriggerConditionTypeEnum = {
  DEVICE_STATUS: 1, // 设备状态
  DEVICE_PROPERTY: 2, // 设备属性
  CURRENT_TIME: 3 // 当前时间
} as const

/** IoT 场景联动触发时间操作符枚举 */
export const IotRuleSceneTriggerTimeOperatorEnum = {
  BEFORE_TIME: { name: '在时间之前', value: 'before_time' }, // 在时间之前
  AFTER_TIME: { name: '在时间之后', value: 'after_time' }, // 在时间之后
  BETWEEN_TIME: { name: '在时间之间', value: 'between_time' }, // 在时间之间
  AT_TIME: { name: '在指定时间', value: 'at_time' }, // 在指定时间
  BEFORE_TODAY: { name: '在今日之前', value: 'before_today' }, // 在今日之前
  AFTER_TODAY: { name: '在今日之后', value: 'after_today' }, // 在今日之后
  TODAY: { name: '在今日之间', value: 'today' } // 在今日之间
} as const

// ========== IoT 产品 ==========

/** IoT 产品设备类型枚举 */
export enum DeviceTypeEnum {
  DEVICE = 0, // 直连设备
  GATEWAY_SUB = 1, // 网关子设备
  GATEWAY = 2 // 网关设备
}

/** IoT 协议类型枚举 */
export enum ProtocolTypeEnum {
  TCP = 'tcp',
  UDP = 'udp',
  WEBSOCKET = 'websocket',
  HTTP = 'http',
  MQTT = 'mqtt',
  EMQX = 'emqx',
  COAP = 'coap',
  MODBUS_TCP_CLIENT = 'modbus_tcp_client',
  MODBUS_TCP_SERVER = 'modbus_tcp_server',
  OPC_UA_CLIENT = 'opc_ua_client'
}

/** IoT 序列化类型枚举 */
export enum SerializeTypeEnum {
  JSON = 'json',
  BINARY = 'binary'
}

// ========== IoT 数据流转 ==========

/** 数据流转目的类型 */
export const IotDataSinkTypeEnum = {
  HTTP: 1,
  TCP: 2,
  WEBSOCKET: 3,
  MQTT: 10,
  DATABASE: 20,
  REDIS_STREAM: 21,
  ROCKETMQ: 30,
  RABBITMQ: 31,
  KAFKA: 32
} as const
