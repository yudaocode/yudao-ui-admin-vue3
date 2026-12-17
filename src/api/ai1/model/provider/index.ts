import request from '@/config/axios'

/** AI 模型供应商分页 Request VO */
export interface AiModelProviderPageReqVO extends PageParam {
  name?: string // 名称，模糊匹配
  platform?: string // 平台，参见 AiPlatformEnum 枚举，对应 ai1_platform 字典
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 模型供应商新增/修改 Request VO */
export interface AiModelProviderSaveReqVO {
  id?: number // 编号
  name: string // 名称
  platform: string // 平台，参见 AiPlatformEnum 枚举，对应 ai1_platform 字典
  apiKey: string // API 密钥
  url?: string // 自定义 API 地址
  headers?: Record<string, string> // 请求 Header
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  avatar?: string // 头像
}

/** AI 模型供应商 Response VO */
export interface AiModelProviderRespVO {
  id: number // 编号
  name: string // 名称
  platform: string // 平台，参见 AiPlatformEnum 枚举，对应 ai1_platform 字典
  apiKey?: string // API 密钥：只在详情接口、且有更新权限时返回；${ENV} 占位符原样返回
  url?: string // 自定义 API 地址
  headers?: Record<string, string> // 请求 Header
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  avatar?: string // 头像
  createTime?: Date // 创建时间
}

/** AI 模型供应商连通测试 Response VO */
export interface AiModelProviderConnectRespVO {
  connectable: boolean // 是否连通
  httpCode?: number // HTTP 状态码
  elapsedMs?: number // 测试耗时，单位：毫秒
  message: string // 测试过程描述
}

/** AI 模型供应商的远程模型 Response VO */
export interface AiModelProviderRemoteModelRespVO {
  model: string // 模型标识
  contextTokens?: number // 上下文窗口 Token 数
  maxOutputTokens?: number // 输出 Token 上限
}

/** AI 模型供应商导入远程模型 Request VO */
export interface AiModelProviderImportModelsReqVO {
  providerId: number // 模型供应商编号
  models: {
    model: string // 模型标识
    contextTokens: number // 上下文窗口 Token 数
    maxOutputTokens: number // 输出 Token 上限
  }[] // 待导入的模型
}

/** 查询模型供应商分页 */
export const getModelProviderPage = async (params: AiModelProviderPageReqVO) => {
  return await request.get<PageResult<AiModelProviderRespVO>>({
    url: '/ai1/model-provider/page',
    params
  })
}

/** 查询模型供应商精简列表：包含禁用的供应商，不含密钥、地址、请求头 */
export const getSimpleModelProviderList = async () => {
  return await request.get<AiModelProviderRespVO[]>({ url: '/ai1/model-provider/simple-list' })
}

/** 查询模型供应商 */
export const getModelProvider = async (id: number) => {
  return await request.get<AiModelProviderRespVO>({ url: '/ai1/model-provider/get?id=' + id })
}

/** 新增模型供应商 */
export const createModelProvider = async (data: AiModelProviderSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/model-provider/create', data })
}

/** 更新模型供应商 */
export const updateModelProvider = async (data: AiModelProviderSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/model-provider/update', data })
}

/** 删除模型供应商 */
export const deleteModelProvider = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/model-provider/delete?id=' + id })
}

/** 测试模型供应商连通性 */
export const testModelProvider = async (id: number) => {
  return await request.post<AiModelProviderConnectRespVO>({
    url: '/ai1/model-provider/test?id=' + id
  })
}

/** 查询模型供应商的远程模型列表：上下文窗口、输出 Token 上限按供应商返回的元数据解析，用于导入时预填 */
export const getRemoteModelList = async (id: number) => {
  return await request.get<AiModelProviderRemoteModelRespVO[]>({
    url: '/ai1/model-provider/remote-model-list?id=' + id
  })
}

/** 查询模型供应商已导入的模型标识列表：含已停用的模型 */
export const getImportedModelList = async (id: number) => {
  return await request.get<string[]>({ url: '/ai1/model-provider/imported-model-list?id=' + id })
}

/** 导入远程模型：返回导入数量；每个模型必须带上下文窗口、输出 Token 上限 */
export const importModelList = async (data: AiModelProviderImportModelsReqVO) => {
  return await request.post<number>({ url: '/ai1/model-provider/import-model-list', data })
}
