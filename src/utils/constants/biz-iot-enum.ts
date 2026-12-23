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
  },

  // ========== 消息转发 ==========
  MESSAGE_FORWARD: {
    method: 'thing.message.forward',
    name: '消息转发',
    upstream: false
  }
}

/** IoT 产品物模型服务调用方式枚举 */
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

/** IoT 产品物模型事件类型枚举 */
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

/** IoT 产品物模型访问模式枚举类 */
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

/** IoT OTA 升级记录状态枚举 */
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
] // 触发器类型选项配置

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

/** IoT 产品数据解析脚本方向枚举 */
export enum IotProductScriptDirectionEnum {
  DECODE = 'decode', // 上行解码
  ENCODE = 'encode' // 下行编码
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
  KAFKA: 32,
  DEVICE: 40, // 转发到设备
  TOPIC: 41 // 转发到 Topic
} as const

export const IotDataSinkDeviceProtocolTips: Record<string, string> = {
  [ProtocolTypeEnum.MQTT]: '目标设备要先订阅这个 Topic。平台不补发离线期间的消息。',
  [ProtocolTypeEnum.EMQX]: '目标设备要先订阅这个 Topic。离线期间的消息按 EMQX 会话配置处理。',
  [ProtocolTypeEnum.TCP]: '目标设备保持连接即可收到。平台不补发离线期间的消息。',
  [ProtocolTypeEnum.WEBSOCKET]: '目标设备保持连接即可收到。平台不补发离线期间的消息。',
  [ProtocolTypeEnum.UDP]: '目标设备要定时上报。超过会话有效期没有上报，就收不到。',
  [ProtocolTypeEnum.COAP]: '目标设备要先观察这个地址。短时间有多条消息时，只保证收到最新一条。'
} // 「转发到设备」支持的接入协议，以及对应的接收说明

// ========== IoT 设备 ==========

/** 设备状态枚举 - 统一的设备状态管理 */
export const IoTDeviceStatusEnum = {
  // 在线状态
  ONLINE: {
    label: '在线',
    value: '1',
    tagType: 'success'
  },
  OFFLINE: {
    label: '离线',
    value: '2',
    tagType: 'danger'
  },
  // 启用状态
  ENABLED: {
    label: '正常',
    value: 0,
    value2: 'enabled',
    tagType: 'success'
  },
  DISABLED: {
    label: '禁用',
    value: 1,
    value2: 'disabled',
    tagType: 'danger'
  },
  // 激活状态
  ACTIVATED: {
    label: '已激活',
    value2: 'activated',
    tagType: 'success'
  },
  NOT_ACTIVATED: {
    label: '未激活',
    value2: 'not_activated',
    tagType: 'info'
  }
} as const

export const DEVICE_SELECTOR_OPTIONS = {
  ALL_DEVICES: {
    id: 0,
    deviceName: '全部设备'
  }
} as const // 设备选择器特殊选项

// ========== IoT 物模型 ==========

/** IoT 产品物模型参数是输入参数还是输出参数 */
export const IoTThingModelParamDirectionEnum = {
  INPUT: 'input', // 输入参数
  OUTPUT: 'output' // 输出参数
} as const

// ========== IoT OTA ==========

/** IoT OTA 任务设备范围枚举 */
export const IoTOtaTaskDeviceScopeEnum = {
  ALL: {
    label: '全部设备',
    value: 1
  },
  SELECT: {
    label: '指定设备',
    value: 2
  }
} as const

/** IoT OTA 任务状态枚举 */
export const IoTOtaTaskStatusEnum = {
  IN_PROGRESS: {
    label: '进行中',
    value: 10
  },
  END: {
    label: '已结束',
    value: 20
  },
  CANCELED: {
    label: '已取消',
    value: 30
  }
} as const

// ========== IoT 告警 ==========

/** IoT 告警接收方式枚举 */
export const IotAlertReceiveTypeEnum = {
  SMS: 1, // 短信
  MAIL: 2, // 邮箱
  NOTIFY: 3 // 站内信
} as const

// ========== IoT 场景联动条件 ==========

/** IoT 场景联动触发条件参数操作符枚举 */
export const IotRuleSceneTriggerConditionParameterOperatorEnum = {
  EQUALS: { name: '等于', value: '=' }, // 等于
  NOT_EQUALS: { name: '不等于', value: '!=' }, // 不等于
  GREATER_THAN: { name: '大于', value: '>' }, // 大于
  GREATER_THAN_OR_EQUALS: { name: '大于等于', value: '>=' }, // 大于等于
  LESS_THAN: { name: '小于', value: '<' }, // 小于
  LESS_THAN_OR_EQUALS: { name: '小于等于', value: '<=' }, // 小于等于
  IN: { name: '在...之中', value: 'in' }, // 在...之中
  NOT_IN: { name: '不在...之中', value: 'not in' }, // 不在...之中
  BETWEEN: { name: '在...之间', value: 'between' }, // 在...之间
  NOT_BETWEEN: { name: '不在...之间', value: 'not between' }, // 不在...之间
  LIKE: { name: '字符串匹配', value: 'like' }, // 字符串匹配
  NOT_NULL: { name: '非空', value: 'not null' } // 非空
} as const

// ========== IoT JSON 参数输入 ==========

/** JSON 参数输入组件类型枚举 */
export const JsonParamsInputTypeEnum = {
  SERVICE: 'service',
  EVENT: 'event',
  PROPERTY: 'property',
  CUSTOM: 'custom'
} as const

/** JSON 参数输入组件类型 */
export type JsonParamsInputType =
  (typeof JsonParamsInputTypeEnum)[keyof typeof JsonParamsInputTypeEnum]

// ========== IoT Modbus ==========

/** Modbus 模式枚举 */
export const ModbusModeEnum = {
  POLLING: 1, // 云端轮询
  ACTIVE_REPORT: 2 // 主动上报
} as const

/** Modbus 帧格式枚举 */
export const ModbusFrameFormatEnum = {
  MODBUS_TCP: 1, // Modbus TCP
  MODBUS_RTU: 2 // Modbus RTU
} as const

/** Modbus 功能码枚举 */
export const ModbusFunctionCodeEnum = {
  READ_COILS: 1, // 读线圈
  READ_DISCRETE_INPUTS: 2, // 读离散输入
  READ_HOLDING_REGISTERS: 3, // 读保持寄存器
  READ_INPUT_REGISTERS: 4 // 读输入寄存器
} as const

export const ModbusFunctionCodeOptions = [
  { value: 1, label: '01 - 读线圈 (Coils)', description: '可读写布尔值' },
  { value: 2, label: '02 - 读离散输入 (Discrete Inputs)', description: '只读布尔值' },
  { value: 3, label: '03 - 读保持寄存器 (Holding Registers)', description: '可读写 16 位数据' },
  { value: 4, label: '04 - 读输入寄存器 (Input Registers)', description: '只读 16 位数据' }
] // Modbus 功能码选项

/** Modbus 原始数据类型枚举 */
export const ModbusRawDataTypeEnum = {
  INT16: 'INT16',
  UINT16: 'UINT16',
  INT32: 'INT32',
  UINT32: 'UINT32',
  FLOAT: 'FLOAT',
  DOUBLE: 'DOUBLE',
  BOOLEAN: 'BOOLEAN',
  STRING: 'STRING'
} as const

export const ModbusRawDataTypeOptions = [
  { value: 'INT16', label: 'INT16', description: '有符号16位整数', registerCount: 1 },
  { value: 'UINT16', label: 'UINT16', description: '无符号16位整数', registerCount: 1 },
  { value: 'INT32', label: 'INT32', description: '有符号32位整数', registerCount: 2 },
  { value: 'UINT32', label: 'UINT32', description: '无符号32位整数', registerCount: 2 },
  { value: 'FLOAT', label: 'FLOAT', description: '32位浮点数', registerCount: 2 },
  { value: 'DOUBLE', label: 'DOUBLE', description: '64位浮点数', registerCount: 4 },
  { value: 'BOOLEAN', label: 'BOOLEAN', description: '布尔值', registerCount: 1 },
  { value: 'STRING', label: 'STRING', description: '字符串', registerCount: 0 }
] // Modbus 原始数据类型选项

export const ModbusByteOrder16Options = [
  { value: 'AB', label: 'AB', description: '大端序' },
  { value: 'BA', label: 'BA', description: '小端序' }
] // Modbus 字节序选项 - 16位

export const ModbusByteOrder32Options = [
  { value: 'ABCD', label: 'ABCD', description: '大端序' },
  { value: 'CDAB', label: 'CDAB', description: '大端字交换' },
  { value: 'DCBA', label: 'DCBA', description: '小端序' },
  { value: 'BADC', label: 'BADC', description: '小端字交换' }
] // Modbus 字节序选项 - 32位

// ========== IoT OPC UA ==========

/**
 * OPC UA 安全策略选项：OPC UA Client 只支持用户名认证，口令必须加密传输，因此不提供 None；
 * 也不包含已废弃的 SHA-1 策略（Basic128Rsa15、Basic256）
 */
export const OpcUaSecurityPolicyOptions = [
  { value: 'Basic256Sha256', label: 'Basic256Sha256' },
  { value: 'Aes128_Sha256_RsaOaep', label: 'Aes128_Sha256_RsaOaep' },
  { value: 'Aes256_Sha256_RsaPss', label: 'Aes256_Sha256_RsaPss' }
]

/** OPC UA 安全模式：用户名认证只能使用 SignAndEncrypt */
export const OpcUaSecurityModeEnum = {
  SIGN_AND_ENCRYPT: 'SignAndEncrypt'
} as const

export const OpcUaSecurityModeOptions = [
  { value: OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT, label: 'SignAndEncrypt（签名并加密）' }
] // OPC UA 安全模式选项

/** OPC UA 认证方式枚举 */
export const OpcUaAuthTypeEnum = {
  ANONYMOUS: 1, // 匿名：OPC UA Client 已不支持，只用于识别历史数据
  USERNAME: 2 // 用户名（账号口令保存在网关本地，按凭据别名引用）
} as const

export const OpcUaAuthTypeOptions = [
  { value: OpcUaAuthTypeEnum.ANONYMOUS, label: '匿名（不支持）' },
  { value: OpcUaAuthTypeEnum.USERNAME, label: '用户名（网关本地凭据）' }
] // OPC UA 认证方式选项：只支持用户名认证；匿名只用于展示历史数据

/** OPC UA 采集方式枚举 */
export const OpcUaCollectModeEnum = {
  POLL: 1, // Read 轮询
  SUBSCRIBE: 2 // MonitoredItem 订阅
} as const

export const OpcUaCollectModeOptions = [
  { value: OpcUaCollectModeEnum.SUBSCRIBE, label: '订阅（MonitoredItem）' },
  { value: OpcUaCollectModeEnum.POLL, label: '轮询（Read）' }
] // OPC UA 采集方式选项

// ========== IoT Redis ==========

/** Redis 数据结构 */
export const IotRedisDataStructureEnum = {
  STREAM: 1,
  HASH: 2,
  LIST: 3,
  SET: 4,
  ZSET: 5,
  STRING: 6
} as const

export const IOT_REDIS_DATA_STRUCTURE_OPTIONS = [
  { label: 'Stream', value: IotRedisDataStructureEnum.STREAM },
  { label: 'Hash', value: IotRedisDataStructureEnum.HASH },
  { label: 'List', value: IotRedisDataStructureEnum.LIST },
  { label: 'Set', value: IotRedisDataStructureEnum.SET },
  { label: 'ZSet', value: IotRedisDataStructureEnum.ZSET },
  { label: 'String', value: IotRedisDataStructureEnum.STRING }
] // Redis 数据结构选项
