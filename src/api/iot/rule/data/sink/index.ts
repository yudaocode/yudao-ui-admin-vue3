import request from '@/config/axios'

/** IoT 数据目的配置的公共字段 */
export interface IotAbstractDataSinkConfig {
  type?: string // 配置类型，参见 IotDataSinkTypeEnum 枚举
}

/** IoT 数据目的 HTTP 配置 */
export interface IotDataSinkHttpConfig extends IotAbstractDataSinkConfig {
  url?: string // 请求 URL
  method?: string // 请求方法
  headers?: Record<string, string> // 请求头
  query?: Record<string, string> // 请求参数
  body?: string // 请求体
}

/** IoT 数据目的 TCP 配置 */
export interface IotDataSinkTcpConfig extends IotAbstractDataSinkConfig {
  host?: string // TCP 服务器地址
  port?: number // TCP 服务器端口
  connectTimeoutMs?: number // 连接超时时间（毫秒）
  readTimeoutMs?: number // 读取超时时间（毫秒）
  ssl?: boolean // 是否启用 SSL
  sslCertPath?: string // SSL 证书路径（当 ssl=true 时需要）
  dataFormat?: string // 数据格式：JSON 或 BINARY
  heartbeatIntervalMs?: number // 心跳间隔时间（毫秒），0 表示不启用心跳
  reconnectIntervalMs?: number // 重连间隔时间（毫秒）
  maxReconnectAttempts?: number // 最大重连次数
}

/** IoT 数据目的 WebSocket 配置 */
export interface IotDataSinkWebSocketConfig extends IotAbstractDataSinkConfig {
  serverUrl?: string // WebSocket 服务器地址
  connectTimeoutMs?: number // 连接超时时间（毫秒）
  sendTimeoutMs?: number // 发送超时时间（毫秒）
  heartbeatIntervalMs?: number // 心跳间隔时间（毫秒），0 表示不启用心跳
  heartbeatMessage?: string // 心跳消息内容（JSON 格式）
  subprotocols?: string // 子协议列表（逗号分隔）
  customHeaders?: string // 自定义请求头（JSON 格式）
  verifySslCert?: boolean // 是否启用 SSL 证书验证（仅对 wss:// 生效）
  dataFormat?: string // 数据格式：JSON 或 TEXT
  reconnectIntervalMs?: number // 重连间隔时间（毫秒）
  maxReconnectAttempts?: number // 最大重连次数
  enableCompression?: boolean // 是否启用压缩
  sendRetryCount?: number // 消息发送重试次数
  sendRetryIntervalMs?: number // 消息发送重试间隔（毫秒）
}

/** IoT 数据目的 MQTT 配置 */
export interface IotDataSinkMqttConfig extends IotAbstractDataSinkConfig {
  url?: string // MQTT 服务器地址
  username?: string // 用户名
  password?: string // 密码
  clientId?: string // 客户端编号
  topic?: string // 主题
}

/** IoT 数据目的「转发到设备」配置 */
export interface IotDataSinkDeviceConfig extends IotAbstractDataSinkConfig {
  productId?: number // 目标产品编号
  deviceId?: number // 目标设备编号
}

/** IoT 数据目的「转发到 Topic」配置 */
export interface IotDataSinkTopicConfig extends IotAbstractDataSinkConfig {
  productId?: number // Topic 所属产品编号
  topicSuffix?: string // Topic 后缀，完整 Topic 为 /broadcast/{productId}/{topicSuffix}
}

/** IoT 数据目的 Database 配置 */
export interface IotDataSinkDatabaseConfig extends IotAbstractDataSinkConfig {
  jdbcUrl?: string // JDBC 连接地址
  username?: string // 数据库用户名
  password?: string // 数据库密码
  tableName?: string // 目标表名
}

/** IoT 数据目的 RocketMQ 配置 */
export interface IotDataSinkRocketMQConfig extends IotAbstractDataSinkConfig {
  nameServer?: string // RocketMQ 名称服务器地址
  accessKey?: string // 访问密钥
  secretKey?: string // 秘密钥匙
  group?: string // 生产者组
  topic?: string // 主题
  tags?: string // 标签
}

/** IoT 数据目的 Kafka 配置 */
export interface IotDataSinkKafkaConfig extends IotAbstractDataSinkConfig {
  bootstrapServers?: string // Kafka 服务器地址
  username?: string // 用户名
  password?: string // 密码
  ssl?: boolean // 是否启用 SSL
  topic?: string // 主题
}

/** IoT 数据目的 RabbitMQ 配置 */
export interface IotDataSinkRabbitMQConfig extends IotAbstractDataSinkConfig {
  host?: string // RabbitMQ 服务器地址
  port?: number // 端口
  virtualHost?: string // 虚拟主机
  username?: string // 用户名
  password?: string // 密码
  exchange?: string // 交换机名称
  routingKey?: string // 路由键
  queue?: string // 队列名称
}

/** IoT 数据目的 Redis 配置 */
export interface IotDataSinkRedisConfig extends IotAbstractDataSinkConfig {
  host?: string // Redis 服务器地址
  port?: number // 端口
  password?: string // 密码
  database?: number // 数据库索引
  dataStructure?: number // Redis 数据结构类型，参见 IotRedisDataStructureEnum 枚举
  topic?: string // 主题/键名
  hashField?: string // Hash 字段名（仅当 dataStructure 为 HASH 时使用）
  scoreField?: string // ZSet 分数字段（仅当 dataStructure 为 ZSET 时使用）
}

/** IoT 数据目的配置，按 type 对应具体实现 */
export type IotDataSinkConfig =
  | IotDataSinkDatabaseConfig
  | IotDataSinkDeviceConfig
  | IotDataSinkHttpConfig
  | IotDataSinkKafkaConfig
  | IotDataSinkMqttConfig
  | IotDataSinkRabbitMQConfig
  | IotDataSinkRedisConfig
  | IotDataSinkRocketMQConfig
  | IotDataSinkTcpConfig
  | IotDataSinkTopicConfig
  | IotDataSinkWebSocketConfig

/** IoT 数据流转目的分页 Request VO */
export interface IotDataSinkPageReqVO extends PageParam {
  name?: string // 数据目的名称
  status?: number // 数据目的状态，参见 CommonStatusEnum 枚举
  type?: number // 数据目的类型，参见 IotDataSinkTypeEnum 枚举
  createTime?: string[] // 创建时间
}

/** IoT 数据流转目的新增/修改 Request VO */
export interface IotDataSinkSaveReqVO {
  id?: number // 数据目的编号
  name: string // 数据目的名称
  description?: string // 数据目的描述
  status: number // 数据目的状态，参见 CommonStatusEnum 枚举
  type: number // 数据目的类型，参见 IotDataSinkTypeEnum 枚举
  config: IotDataSinkConfig // 数据目的配置
}

/** IoT 数据流转目的 Response VO */
export interface IotDataSinkRespVO {
  id: number // 数据目的编号
  name: string // 数据目的名称
  description?: string // 数据目的描述
  status: number // 数据目的状态，参见 CommonStatusEnum 枚举
  type: number // 数据目的类型，参见 IotDataSinkTypeEnum 枚举
  config?: IotDataSinkConfig // 数据目的配置
  createTime: Date // 创建时间
}

/** 查询数据目的分页 */
export const getDataSinkPage = async (params: IotDataSinkPageReqVO) => {
  return await request.get<PageResult<IotDataSinkRespVO>>({ url: `/iot/data-sink/page`, params })
}

/** 查询数据目的 */
export const getDataSink = async (id: number) => {
  return await request.get<IotDataSinkRespVO>({ url: `/iot/data-sink/get?id=` + id })
}

/** 新增数据目的 */
export const createDataSink = async (data: IotDataSinkSaveReqVO) => {
  return await request.post<number>({ url: `/iot/data-sink/create`, data })
}

/** 更新数据目的 */
export const updateDataSink = async (data: IotDataSinkSaveReqVO) => {
  return await request.put<boolean>({ url: `/iot/data-sink/update`, data })
}

/** 删除数据目的 */
export const deleteDataSink = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/data-sink/delete?id=` + id })
}

/** 查询数据目的精简列表 */
export const getSimpleDataSinkList = async () => {
  return await request.get<IotDataSinkRespVO[]>({
    url: '/iot/data-sink/simple-list'
  })
}
