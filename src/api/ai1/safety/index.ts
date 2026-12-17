import request from '@/config/axios'

/** AI 敏感词配置分页 Request VO */
export interface AiSensitiveWordConfigPageReqVO extends PageParam {
  name?: string // 配置名称，模糊匹配
  category?: number // 分类，参见 ai1_sensitive_word_category 字典
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 敏感词配置新增/修改 Request VO */
export interface AiSensitiveWordConfigSaveReqVO {
  id?: number // 编号
  category: number // 分类，参见 ai1_sensitive_word_category 字典
  name: string // 配置名称
  description?: string // 描述
  words?: string[] // 敏感词
  action: number // 命中动作，参见 AiSensitiveWordActionEnum 枚举
  replacement?: string // 替换文本：命中动作为替换时必填
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 敏感词配置 Response VO */
export interface AiSensitiveWordConfigRespVO {
  id: number // 编号
  category: number // 分类，参见 ai1_sensitive_word_category 字典
  name: string // 配置名称
  description?: string // 描述
  words?: string[] // 敏感词；精简列表不返回
  action: number // 命中动作，参见 AiSensitiveWordActionEnum 枚举
  replacement?: string // 替换文本
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 查询敏感词配置分页 */
export const getSensitiveWordConfigPage = async (params: AiSensitiveWordConfigPageReqVO) => {
  return await request.get<PageResult<AiSensitiveWordConfigRespVO>>({
    url: '/ai1/sensitive-word-config/page',
    params
  })
}

/** 查询敏感词配置 */
export const getSensitiveWordConfig = async (id: number) => {
  return await request.get<AiSensitiveWordConfigRespVO>({
    url: '/ai1/sensitive-word-config/get?id=' + id
  })
}

/** 查询已开启的敏感词配置精简列表：Agent 选用，不返回敏感词 */
export const getSimpleSensitiveWordConfigList = async () => {
  return await request.get<AiSensitiveWordConfigRespVO[]>({
    url: '/ai1/sensitive-word-config/simple-list'
  })
}

/** 新增敏感词配置 */
export const createSensitiveWordConfig = async (data: AiSensitiveWordConfigSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/sensitive-word-config/create', data })
}

/** 更新敏感词配置 */
export const updateSensitiveWordConfig = async (data: AiSensitiveWordConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/sensitive-word-config/update', data })
}

/** 更新敏感词配置状态 */
export const updateSensitiveWordConfigStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/ai1/sensitive-word-config/update-status',
    params: { id, status }
  })
}

/** 删除敏感词配置 */
export const deleteSensitiveWordConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/sensitive-word-config/delete?id=' + id })
}
