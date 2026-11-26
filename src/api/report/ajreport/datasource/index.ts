import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 数据源 VO */
export interface AjDataSourceVO {
  id?: number
  code: string // 数据源编码，唯一，创建后不可改；数据集通过 sourceCode 引用
  name: string
  description?: string
  type: string // 数据源类型，取值见 type-list 的 type，创建后不可改
  config?: string // 连接配置 JSON 字符串，键名即 type-list 里字段的 name；库里直接以 JSON 原文存储；响应里 password 一律为空串（修改时重新输入，同 infra 数据源），header、body 原样返回；HTTP 数据源第三方鉴权 auth 的 header、body 同 password 为空串、修改时重新输入；分页不返回
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  createTime?: Date
  updateTime?: Date
  version?: number // 乐观锁版本号，修改时必须带回
}

/** 数据源分页查询条件 */
export interface AjDataSourcePageReqVO extends PageParam {
  code?: string
  name?: string
  type?: string
}

/** 测试连接请求：同 AJ-Report，只按提交的类型、配置测试；口令按提交的值测试（同 infra 数据源，不读库里的口令） */
export interface AjDataSourceTestReqVO {
  type: string
  config: string
}

/** 数据源类型的连接表单：单个字段 */
export interface AjDataSourceTypeFieldVO {
  name: string // 在 config 里的键名
  label: string
  required: boolean
  placeholder?: string
  inputType?: 'text' | 'password' | 'textarea' | 'select'
  options?: Array<{ label: string; value: string }>
  defaultValue?: string
}

/** 数据源类型的连接表单定义：前端只按 type 取 fields；类型下拉、名称、排序、启用取宿主字典 report_aj_data_source_type */
export interface AjDataSourceTypeVO {
  type: string // 类型取值，与后端 AjDataSourceTypeEnum 一致
  fields: AjDataSourceTypeFieldVO[]
}

// 查询数据源分页
export const getDataSourcePage = async (params: AjDataSourcePageReqVO) => {
  return await request.get<PageResult<AjDataSourceVO[]>>({
    url: '/report/aj/data-source/page',
    params
  })
}

// 查询数据源详情
export const getDataSource = async (id: number) => {
  return await request.get<AjDataSourceVO>({ url: '/report/aj/data-source/get?id=' + id })
}

// 新增数据源，返回 id
export const createDataSource = async (data: AjDataSourceVO) => {
  return await request.post<number>({ url: '/report/aj/data-source/create', data })
}

// 修改数据源
export const updateDataSource = async (data: AjDataSourceVO) => {
  return await request.put<boolean>({ url: '/report/aj/data-source/update', data })
}

// 删除数据源
export const deleteDataSource = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/data-source/delete?id=' + id })
}

// 批量删除数据源
export const deleteDataSourceList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/data-source/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 获得数据源精简列表：只返回开启、且类型可用（字典 report_aj_data_source_type 已启用）的数据源，只含 code、name、type
export const getSimpleDataSourceList = async () => {
  return await request.get<AjDataSourceVO[]>({ url: '/report/aj/data-source/simple-list' })
}

// 测试连接，失败时接口返回错误码并由 axios 封装弹出提示
export const testDataSourceConnection = async (data: AjDataSourceTestReqVO) => {
  return await request.post<boolean>({
    url: '/report/aj/data-source/test-connection',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 获得各数据源类型的连接表单定义：返回后端枚举的全部类型，不读字典
// 只供新增/修改弹窗按 type 取动态连接字段；类型下拉、列表名称、搜索下拉直接用宿主字典 DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE
export const getDataSourceTypeList = async () => {
  return await request.get<AjDataSourceTypeVO[]>({ url: '/report/aj/data-source/type-list' })
}
