import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 数据源 Response VO */
export interface AjDataSourceRespVO {
  id?: number // 编号，精简列表不返回
  code: string // 数据源编码，唯一，创建后不可改；数据集通过 sourceCode 引用
  name: string // 数据源名称
  description?: string // 数据源描述
  type: string // 数据源类型，取值见 type-list 的 type，创建后不可改
  config?: string // 连接配置 JSON 字符串，分页不返回
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
  version?: number // 乐观锁版本号，修改时必须带回
}

/** 数据源新增/修改 Request VO */
export interface AjDataSourceSaveReqVO {
  id?: number // 编号，修改时必填
  code: string // 数据源编码，唯一，创建后不可改
  name: string // 数据源名称
  description?: string // 数据源描述
  type: string // 数据源类型，取值见 type-list 的 type，创建后不可改
  config?: string // 连接配置 JSON 字符串
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  version?: number // 乐观锁版本号，修改时必须带回
}

/** 数据源分页 Request VO */
export interface AjDataSourcePageReqVO extends PageParam {
  code?: string // 数据源编码，模糊匹配
  name?: string // 数据源名称，模糊匹配
  type?: string // 数据源类型，参见 AjDataSourceTypeEnum 枚举
}

/** 数据源测试连接 Request VO：同 AJ-Report，只按提交的类型、配置测试；口令按提交的值测试（同 infra 数据源，不读库里的口令） */
export interface AjDataSourceTestReqVO {
  type: string // 数据源类型，参见 AjDataSourceTypeEnum 枚举
  config: string // 连接配置 JSON 字符串
}

/** 数据源类型的连接表单 Response VO：前端只按 type 取 fields；类型下拉、名称、排序、启用取宿主字典 report_aj_data_source_type */
export interface AjDataSourceTypeRespVO {
  type: string // 类型取值，与后端 AjDataSourceTypeEnum 一致
  fields: {
    name: string // 在 config 里的键名
    label: string // 显示名
    required: boolean // 是否必填
    placeholder?: string // 输入提示
    inputType?: string // 输入框类型：text、password、textarea
    options?: Array<{ label: string; value: string }> // 下拉选项
    defaultValue?: string // 默认值
  }[] // 连接表单的字段
}

/** 查询数据源分页 */
export const getDataSourcePage = async (params: AjDataSourcePageReqVO) => {
  return await request.get<PageResult<AjDataSourceRespVO[]>>({
    url: '/report/aj/data-source/page',
    params
  })
}

/** 查询数据源 */
export const getDataSource = async (id: number) => {
  return await request.get<AjDataSourceRespVO>({
    url: '/report/aj/data-source/get',
    params: { id }
  })
}

/** 新增数据源，返回 id */
export const createDataSource = async (data: AjDataSourceSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-source/create', data })
}

/** 更新数据源 */
export const updateDataSource = async (data: AjDataSourceSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/data-source/update', data })
}

/** 删除数据源 */
export const deleteDataSource = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/data-source/delete', params: { id } })
}

/** 批量删除数据源 */
export const deleteDataSourceList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/data-source/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 查询数据源精简列表：只返回开启、且类型可用（字典 report_aj_data_source_type 已启用）的数据源，只含 code、name、type */
export const getSimpleDataSourceList = async () => {
  return await request.get<AjDataSourceRespVO[]>({ url: '/report/aj/data-source/simple-list' })
}

/** 测试数据源连接：失败时接口返回错误码并由 axios 封装弹出提示 */
export const testDataSourceConnection = async (data: AjDataSourceTestReqVO) => {
  return await request.post<boolean>({
    url: '/report/aj/data-source/test-connection',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

/**
 * 查询各数据源类型的连接表单定义：返回后端枚举的全部类型，不读字典
 * 只供新增/修改弹窗按 type 取动态连接字段；类型下拉、列表名称、搜索下拉直接用宿主字典 DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE
 */
export const getDataSourceTypeList = async () => {
  return await request.get<AjDataSourceTypeRespVO[]>({ url: '/report/aj/data-source/type-list' })
}
