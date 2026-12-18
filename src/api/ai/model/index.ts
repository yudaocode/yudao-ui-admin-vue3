import request from '@/config/axios'

/** AI 模型分页 Request VO */
export interface AiModelPageReqVO extends PageParam {
  name?: string // 模型名字，模糊匹配
  model?: string // 模型标识，模糊匹配
  platform?: string // 模型平台，参见 AiPlatformEnum 枚举
  providerId?: number // 模型供应商编号
  type?: number // 模型类型，参见 AiModelTypeEnum 枚举
}

/** AI 模型的思考档位 */
export interface AiModelReasoningLevelSaveReqVO {
  level: string // 档位值
  options: Record<string, unknown> // 思考参数
}

/** AI 模型的思考配置 */
export interface AiModelReasoningConfigSaveReqVO {
  levels: AiModelReasoningLevelSaveReqVO[] // 档位数组，从低到高；为空表示清空
  defaultLevel?: string // 默认档位
}

/** AI 模型新增/修改 Request VO */
export interface AiModelSaveReqVO {
  id?: number // 编号
  providerId: number // 模型供应商编号
  name: string // 模型名字
  description?: string // 模型简介
  iconUrl?: string // 模型图标地址
  model: string // 模型标识
  platform: string // 模型平台，参见 AiPlatformEnum 枚举
  type: number // 模型类型，参见 AiModelTypeEnum 枚举
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举
  temperature?: number // 温度参数
  topP?: number // 核采样参数 Top-P，为空时使用厂商默认值
  topK?: number // Top-K 候选词采样参数，为空时使用厂商默认值
  contextTokens?: number // 上下文窗口 Token 数，对话模型必填
  maxOutputTokens?: number // 输出 Token 上限，对话模型必填
  inputModalities?: string[] // 输入模态数组，参见 AiModelInputModalityEnum 枚举
  reasoningConfig?: AiModelReasoningConfigSaveReqVO // 思考配置；为空表示未配置
}

/** AI 模型 Response VO */
export interface AiModelRespVO {
  id: number // 编号
  providerId: number // 模型供应商编号
  name: string // 模型名字
  description?: string // 模型简介
  iconUrl?: string // 模型图标地址
  model: string // 模型标识
  platform: string // 模型平台，参见 AiPlatformEnum 枚举
  type: number // 模型类型，参见 AiModelTypeEnum 枚举
  sort?: number // 排序
  status?: number // 状态，参见 CommonStatusEnum 枚举
  temperature?: number // 温度参数
  topP?: number // 核采样参数 Top-P，为空时使用厂商默认值
  topK?: number // Top-K 候选词采样参数，为空时使用厂商默认值
  contextTokens?: number // 上下文窗口 Token 数
  maxOutputTokens?: number // 输出 Token 上限
  inputModalities?: string[] // 输入模态数组，参见 AiModelInputModalityEnum 枚举
  reasoningConfig?: AiModelReasoningConfigSaveReqVO // 思考配置；为空表示未配置
  createTime: Date // 创建时间
}

/** AI 模型验证 Response VO */
export interface AiModelTestRespVO {
  success: boolean // 是否验证通过
  type: number // 模型类型，参见 AiModelTypeEnum 枚举
  message: string // 结果说明，失败时为根因
  elapsedMs?: number // 耗时，单位：毫秒
  dimension?: number // 向量维度，仅嵌入模型
}

/** 查询模型分页 */
export const getModelPage = async (params: AiModelPageReqVO) => {
  return await request.get<PageResult<AiModelRespVO>>({ url: '/ai1/model/page', params })
}

/** 查询模型精简列表 */
export const getSimpleModelList = async (type?: number, platform?: string) => {
  return await request.get<AiModelRespVO[]>({
    url: '/ai1/model/simple-list',
    params: { type, platform }
  })
}

/** 查询模型 */
export const getModel = async (id: number) => {
  return await request.get<AiModelRespVO>({ url: '/ai1/model/get?id=' + id })
}

/** 新增模型 */
export const createModel = async (data: AiModelSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/model/create', data })
}

/** 更新模型 */
export const updateModel = async (data: AiModelSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/model/update', data })
}

/** 删除模型 */
export const deleteModel = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/model/delete?id=' + id })
}

/** 验证模型：按类型实际调用一次（对话、嵌入、重排），文字识别只校验配置 */
export const testModel = async (id: number) => {
  return await request.post<AiModelTestRespVO>({ url: '/ai1/model/test?id=' + id })
}
