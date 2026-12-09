import request from '@/config/axios'

/** 数据源配置创建/修改 Request VO */
export interface DataSourceConfigSaveReqVO {
  id?: number // 主键编号
  name: string // 数据源名称
  url: string // 数据源连接
  username: string // 用户名
  password: string // 密码
}

/** 数据源配置 Response VO */
export interface DataSourceConfigRespVO {
  id: number // 主键编号
  name: string // 数据源名称
  url: string // 数据源连接
  username: string // 用户名
  createTime: Date // 创建时间
}

/** 新增数据源配置 */
export const createDataSourceConfig = async (data: DataSourceConfigSaveReqVO) => {
  return await request.post<number>({ url: '/infra/data-source-config/create', data })
}

/** 更新数据源配置 */
export const updateDataSourceConfig = async (data: DataSourceConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/infra/data-source-config/update', data })
}

/** 删除数据源配置 */
export const deleteDataSourceConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/infra/data-source-config/delete?id=' + id })
}

/** 批量删除数据源配置 */
export const deleteDataSourceConfigList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/infra/data-source-config/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 查询数据源配置 */
export const getDataSourceConfig = async (id: number) => {
  return await request.get<DataSourceConfigRespVO>({
    url: '/infra/data-source-config/get?id=' + id
  })
}

/** 查询数据源配置列表 */
export const getDataSourceConfigList = async () => {
  return await request.get<DataSourceConfigRespVO[]>({ url: '/infra/data-source-config/list' })
}
