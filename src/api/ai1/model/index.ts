import request from '@/config/axios'

// AI 模型 VO
export interface ModelVO {
  id: number // 编号
  providerId: number // 模型供应商编号
  name: string // 模型名字
  description?: string // 模型简介
  iconUrl?: string // 模型图标地址
  model: string // 模型标识
  platform: string // 模型平台
  type: number // 模型类型
  sort: number // 排序
  status: number // 状态
  temperature?: number // 温度参数
  topP?: number // 核采样参数 Top-P，为空时使用厂商默认值
  topK?: number // Top-K 候选词采样参数，为空时使用厂商默认值
  contextTokens?: number // 上下文窗口 Token 数，对话模型必填
  maxOutputTokens?: number // 输出 Token 上限，对话模型必填
  inputModalities?: string[] // 输入模态数组
  reasoningConfig?: ModelReasoningConfigVO // 思考配置；为空表示未配置，simple-list 不返回
}

// AI 模型的思考配置
export interface ModelReasoningConfigVO {
  levels: ModelReasoningLevelVO[] // 档位数组，从低到高；为空表示清空
  defaultLevel?: string // 默认档位
}

// AI 模型的思考档位
export interface ModelReasoningLevelVO {
  level: string // 档位值
  options: Record<string, unknown> // 思考参数
}

/** AI 模型验证结果 */
export interface ModelTestVO {
  success: boolean // 是否验证通过
  type: number // 模型类型
  message: string // 结果说明，失败时为根因
  elapsedMs?: number // 耗时，单位：毫秒
  dimension?: number // 向量维度，仅嵌入模型
}

/** AI 模型能力提示 */
export interface ModelCapabilityHintVO {
  platform?: string // 平台，参见 AiPlatformEnum 枚举；为空表示所有平台
  level: number // 能力级别，参见 AiModelCapabilityEnum 枚举：1 必须、2 应当、3 可降级
  feature: string // 能力编码，参见 AiModelCapabilityEnum 枚举
  message: string // 提示内容
}

// AI 模型 API
export const ModelApi = {
  // 查询模型分页
  getModelPage: async (params: any) => {
    return await request.get({ url: `/ai1/model/page`, params })
  },

  // 获得模型列表
  getModelSimpleList: async (type?: number, platform?: string) => {
    return await request.get({
      url: `/ai1/model/simple-list`,
      params: {
        type,
        platform
      }
    })
  },

  // 查询模型详情
  getModel: async (id: number) => {
    return await request.get({ url: `/ai1/model/get?id=` + id })
  },

  // 新增模型
  createModel: async (data: ModelVO) => {
    return await request.post({ url: `/ai1/model/create`, data })
  },

  // 修改模型
  updateModel: async (data: ModelVO) => {
    return await request.put({ url: `/ai1/model/update`, data })
  },

  // 删除模型
  deleteModel: async (id: number) => {
    return await request.delete({ url: `/ai1/model/delete?id=` + id })
  },

  // 验证模型：按类型实际调用一次（对话、嵌入、重排），文字识别只校验配置
  testModel: async (id: number): Promise<ModelTestVO> => {
    return await request.post({ url: `/ai1/model/test?id=` + id })
  },

  // 查询模型能力提示列表：当前制品相对基准实现的能力差异，没有差异时为空
  getModelCapabilityHintList: async (): Promise<ModelCapabilityHintVO[]> => {
    return await request.get({ url: `/ai1/model/capability-hint-list` })
  }
}
