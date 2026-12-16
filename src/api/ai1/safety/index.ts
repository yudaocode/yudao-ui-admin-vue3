import request from '@/config/axios'

/** AI 敏感词配置信息 */
export interface SensitiveWordConfig {
  id?: number // 编号
  category: string // 分类
  name: string // 配置名称
  description?: string // 描述
  words: string[] // 敏感词
  action: number // 命中动作，参见 AiSensitiveWordActionEnum
  replacement?: string // 替换文本：命中动作为替换时使用
  status: number // 状态
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

// AI 敏感词配置 API
export const SensitiveWordConfigApi = {
  // 查询敏感词配置分页（控制台）
  getSensitiveWordConfigPage: async (params: any) => {
    return await request.get({ url: `/ai1/sensitive-word-config/page`, params })
  },

  // 查询敏感词配置详情（控制台）
  getSensitiveWordConfig: async (id: number): Promise<SensitiveWordConfig> => {
    return await request.get({ url: `/ai1/sensitive-word-config/get?id=` + id })
  },

  // 查询敏感词配置的全部分类（控制台）
  getSensitiveWordConfigCategoryList: async (): Promise<string[]> => {
    return await request.get({ url: `/ai1/sensitive-word-config/category-list` })
  },

  // 查询已开启的敏感词配置精简列表（Agent 表单使用，不含敏感词）
  getSensitiveWordConfigSimpleList: async (): Promise<SensitiveWordConfig[]> => {
    return await request.get({ url: `/ai1/sensitive-word-config/simple-list` })
  },

  // 新增敏感词配置
  createSensitiveWordConfig: async (data: SensitiveWordConfig) => {
    return await request.post({ url: `/ai1/sensitive-word-config/create`, data })
  },

  // 修改敏感词配置
  updateSensitiveWordConfig: async (data: SensitiveWordConfig) => {
    return await request.put({ url: `/ai1/sensitive-word-config/update`, data })
  },

  // 开启、停用敏感词配置
  updateSensitiveWordConfigStatus: async (id: number, status: number) => {
    return await request.put({
      url: `/ai1/sensitive-word-config/update-status`,
      params: { id, status }
    })
  },

  // 删除敏感词配置
  deleteSensitiveWordConfig: async (id: number) => {
    return await request.delete({ url: `/ai1/sensitive-word-config/delete?id=` + id })
  }
}
