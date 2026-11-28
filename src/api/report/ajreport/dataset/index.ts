import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 数据集参数 */
export interface AjDataSetParamVO {
  id?: number
  name: string
  description?: string
  type?: string
  sampleValue?: string
  required: boolean // 是否必填
  validationScript?: string // JS 校验规则脚本，需要 report:aj:data-set:script 权限才能修改
  sort?: number // 排序，保存时按提交顺序从 1 重新编号
}

/** 数据集数据转换 */
export interface AjDataSetTransformVO {
  id?: number
  type: string // 转换类型：js / javaBean / dict，对应后端 AjDataSetTransformTypeEnum
  transformScript?: string // 转换脚本：js、javaBean 类型为脚本，dict 类型为 AJ 字段映射 JSON 字符串
  sort?: number // 排序，保存时按提交顺序从 1 重新编号
  stage?: string // 执行阶段：before 前置处理（仅 js、javaBean，data 第 1 行是查询参数）、after 后置转换（默认），对应后端 AjDataSetTransformStageEnum
}

/** 数据集 VO（详情含参数和转换） */
export interface AjDataSetVO {
  id?: number
  code: string
  name: string
  description?: string
  type: string // sql / http
  sourceCode?: string // SQL 类型必填
  query?: string // SQL 文本；HTTP 类型时为 { apiUrl, method, header, body } 的 JSON 字符串
  sampleResult?: string // 结果样例 JSON 字符串，只保留第一行
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  cacheTime?: number // 结果缓存时长（秒），0 或空不缓存；生效范围见后端 AjDataSetServiceImpl#buildResultCacheKey
  version?: number // 乐观锁版本号，修改时必须带回
  params?: AjDataSetParamVO[] // 查询参数
  transforms?: AjDataSetTransformVO[] // 数据转换
  createTime?: Date
  updateTime?: Date
}

/** 数据集分页查询条件 */
export interface AjDataSetPageReqVO extends PageParam {
  code?: string
  name?: string
  sourceCode?: string
  type?: string
}

/** 数据集精简信息（仅开启项） */
export interface AjDataSetSimpleVO {
  id: number
  code: string
  name: string
  description?: string
  type: string
}

/** 按编码获取数据集（设计器用，最少披露） */
export interface AjDataSetByCodeVO {
  code: string
  name: string
  description?: string
  type: string
  sampleFields?: string[]
  dataSetParams?: Pick<
    AjDataSetParamVO,
    'name' | 'description' | 'type' | 'sampleValue' | 'required'
  >[]
}

/** 测试预览请求 */
export interface AjDataSetTestReqVO {
  id?: number // 修改已有数据集时传入：没有脚本权限、脚本未改动时也能测试预览
  type: string
  sourceCode?: string
  query?: string
  params: AjDataSetParamVO[]
  transforms: AjDataSetTransformVO[]
}

/** 测试预览结果 */
export interface AjDataSetTestRespVO extends PageResult<Record<string, any>[]> {
  columns?: string[] // SQL 结果集的列名（关系型数据源才有），查询 0 行时也有，用于生成只含字段名的结果样例
}

/** 校验参数请求：整行参数提交（同源），作为 JS 校验规则 verification(data) 的入参 */
export interface AjDataSetVerifyParamReqVO {
  setCode?: string // 数据集编码
  name?: string
  description?: string
  type?: string
  sampleValue?: string
  required?: boolean
  validationScript: string
  sort?: number
}

/** 复制数据集请求 */
export interface AjDataSetCopyReqVO {
  id: number
  code: string
  name: string
}

/** 导入数据集结果 */
export interface AjDataSetImportRespVO {
  createCodes: string[] // 新建的数据集编码
  existCodes: string[] // 编码已存在、跳过的数据集编码
}

// 查询数据集分页
export const getDataSetPage = async (params: AjDataSetPageReqVO) => {
  return await request.get<PageResult<AjDataSetVO[]>>({ url: '/report/aj/data-set/page', params })
}

// 查询数据集详情（连同参数、转换）
export const getDataSet = async (id: number) => {
  return await request.get<AjDataSetVO>({ url: '/report/aj/data-set/get?id=' + id })
}

// 新增数据集，返回 id
export const createDataSet = async (data: AjDataSetVO) => {
  return await request.post<number>({ url: '/report/aj/data-set/create', data })
}

// 修改数据集
export const updateDataSet = async (data: AjDataSetVO) => {
  return await request.put<boolean>({ url: '/report/aj/data-set/update', data })
}

// 删除数据集
export const deleteDataSet = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/data-set/delete?id=' + id })
}

// 批量删除数据集
export const deleteDataSetList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/data-set/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 复制数据集
export const copyDataSet = async (data: AjDataSetCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-set/copy', data })
}

// 测试预览：list 为取数结果行，total 只有分页取数时有值，否则为 0
export const testDataSet = async (data: AjDataSetTestReqVO) => {
  return await request.post<AjDataSetTestRespVO>({
    url: '/report/aj/data-set/test',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 校验参数的 JS 规则；通过时返回校验结果（真值或替换后的文本），不通过时返回空
export const verifyDataSetParam = async (data: AjDataSetVerifyParamReqVO) => {
  return await request.post<string | boolean | null>({
    url: '/report/aj/data-set/verify-param',
    data
  })
}

// 获得数据集精简列表（仅开启项）
export const getSimpleDataSetList = async () => {
  return await request.get<AjDataSetSimpleVO[]>({ url: '/report/aj/data-set/simple-list' })
}

// 按编码获取数据集（设计器用）
export const getDataSetByCode = async (setCode: string) => {
  return await request.get<AjDataSetByCodeVO>({
    url: '/report/aj/data-set/get-by-code',
    params: { setCode }
  })
}

// 导出数据集定义（JSON，同大屏 ZIP 里的 dataset.json），返回 Blob
export const exportDataSet = async (ids: number[]) => {
  return await request.download<Blob>({
    url: '/report/aj/data-set/export',
    params: { ids: ids.join(',') }
  })
}

// 导入数据集定义（JSON），表单字段 file；编码已存在的跳过
export const importDataSet = async (file: File | Blob) => {
  const data = new FormData()
  data.append('file', file)
  return await request.upload<IResponse<AjDataSetImportRespVO>>({
    url: '/report/aj/data-set/import',
    data
  })
}
