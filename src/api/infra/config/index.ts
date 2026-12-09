import request from '@/config/axios'

/** 参数配置分页 Request VO */
export interface ConfigPageReqVO extends PageParam {
  name?: string // 参数名称，模糊匹配
  key?: string // 参数键名，模糊匹配
  type?: number // 参数类型，参见 SysConfigTypeEnum 枚举
  createTime?: string[] // 创建时间
}

/** 参数配置创建/修改 Request VO */
export interface ConfigSaveReqVO {
  id?: number // 参数配置序号
  category: string // 参数分组
  name: string // 参数名称
  key: string // 参数键名
  value: string // 参数键值
  visible: boolean // 是否可见
  remark?: string // 备注
}

/** 参数配置信息 Response VO */
export interface ConfigRespVO {
  id: number // 参数配置序号
  category: string // 参数分类
  name: string // 参数名称
  key: string // 参数键名
  value: string // 参数键值
  type: number // 参数类型，参见 SysConfigTypeEnum 枚举
  visible: boolean // 是否可见
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询参数配置分页 */
export const getConfigPage = async (params: ConfigPageReqVO) => {
  return await request.get<PageResult<ConfigRespVO[]>>({ url: '/infra/config/page', params })
}

/** 查询参数配置 */
export const getConfig = async (id: number) => {
  return await request.get<ConfigRespVO>({ url: '/infra/config/get?id=' + id })
}

/** 根据参数键名查询参数值 */
export const getConfigValueByKey = async (key: string) => {
  return await request.get<string>({ url: '/infra/config/get-value-by-key?key=' + key })
}

/** 新增参数配置 */
export const createConfig = async (data: ConfigSaveReqVO) => {
  return await request.post<number>({ url: '/infra/config/create', data })
}

/** 更新参数配置 */
export const updateConfig = async (data: ConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/infra/config/update', data })
}

/** 删除参数配置 */
export const deleteConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/infra/config/delete?id=' + id })
}

/** 批量删除参数配置 */
export const deleteConfigList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/infra/config/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出参数配置 Excel */
export const exportConfig = async (params: ConfigPageReqVO) => {
  return await request.download<Blob>({ url: '/infra/config/export-excel', params })
}
