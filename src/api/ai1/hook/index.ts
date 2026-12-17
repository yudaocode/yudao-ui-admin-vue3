import request from '@/config/axios'

/** AI Hook 分页 Request VO */
export interface AiHookPageReqVO extends PageParam {
  name?: string // Hook 名称，模糊匹配
  type?: number // 脚本类型，参见 AiScriptTypeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI Hook 新增/修改 Request VO */
export interface AiHookSaveReqVO {
  id?: number // 编号
  name: string // Hook 名称
  type?: number // 脚本类型，参见 AiScriptTypeEnum 枚举，只支持 BEAN、GROOVY
  description?: string // 说明
  className?: string // 内置 Hook 的类全名
  scriptCode?: string // 自定义 Hook 的 Groovy 脚本
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI Hook Response VO */
export interface AiHookRespVO {
  id: number // 编号
  name: string // Hook 名称
  type: number // 脚本类型，参见 AiScriptTypeEnum 枚举，只支持 BEAN、GROOVY
  description?: string // 说明
  className?: string // 内置 Hook 的类全名
  scriptCode?: string // 自定义 Hook 的 Groovy 脚本；分页、精简列表不返回
  status: number // 状态，参见 CommonStatusEnum 枚举
  agentCount?: number // 选用它的 Agent 数量；只有分页返回
  createTime: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 查询 Hook 分页（控制台） */
export const getHookPage = async (params: AiHookPageReqVO) => {
  return await request.get<PageResult<AiHookRespVO>>({ url: '/ai1/hook/page', params })
}

/** 查询 Hook（控制台） */
export const getHook = async (id: number) => {
  return await request.get<AiHookRespVO>({ url: '/ai1/hook/get?id=' + id })
}

/** 查询已开启的 Hook 精简列表：Agent 表单使用，不含脚本代码 */
export const getSimpleHookList = async () => {
  return await request.get<AiHookRespVO[]>({ url: '/ai1/hook/simple-list' })
}

/** 新增自定义 Hook */
export const createHook = async (data: AiHookSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/hook/create', data })
}

/** 更新自定义 Hook */
export const updateHook = async (data: AiHookSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/hook/update', data })
}

/** 更新 Hook 状态 */
export const updateHookStatus = async (id: number, status: number) => {
  return await request.put<boolean>({ url: '/ai1/hook/update-status', params: { id, status } })
}

/** 删除自定义 Hook */
export const deleteHook = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/hook/delete?id=' + id })
}
