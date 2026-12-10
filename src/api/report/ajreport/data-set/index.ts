import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 数据集查询参数 */
export interface AjDataSetParam {
  id?: number // 编号；新增的参数为空
  name: string // 参数名，对应 SQL 里的 ${参数名}
  description?: string // 参数描述
  type?: string // 参数类型
  sampleValue?: string // 示例值
  required: boolean // 是否必填
  validationScript?: string // 校验脚本（JS）
  sort?: number // 排序，保存时按提交顺序从 1 重新编号
}

/** 数据集数据转换 */
export interface AjDataSetTransform {
  id?: number // 编号；新增的转换为空
  type: string // 转换类型，参见 AjDataSetTransformTypeEnum 枚举
  transformScript?: string // 转换脚本：js、javaBean 类型为脚本，dict 类型为 AJ 字段映射 JSON 字符串
  sort?: number // 排序，保存时按提交顺序从 1 重新编号
  stage?: string // 执行阶段，参见 AjDataSetTransformStageEnum 枚举
}

/** 数据集 Response VO（详情含参数和转换） */
export interface AjDataSetRespVO {
  id: number // 编号
  code: string // 数据集编码
  name: string // 数据集名称
  description?: string // 数据集描述
  type: string // sql / http
  sourceCode?: string // SQL 类型必填
  query?: string // SQL 文本；HTTP 类型时为 { apiUrl, method, header, body } 的 JSON 字符串
  sampleResult?: string // 结果样例 JSON 字符串，只保留第一行
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  cacheTime?: number // 结果缓存时长，单位：秒；0 或空不缓存
  version?: number // 乐观锁版本号，修改时必须带回
  params?: AjDataSetParam[] // 查询参数，仅详情返回
  transforms?: AjDataSetTransform[] // 数据转换，仅详情返回
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 数据集新增/修改 Request VO */
export interface AjDataSetSaveReqVO {
  id?: number // 编号，修改时必填
  code: string // 未删除的数据集中唯一，创建后不可改
  name: string // 数据集名称
  description?: string // 数据集描述
  type: string // sql / http
  sourceCode?: string // SQL 类型必填
  query?: string // SQL 文本；HTTP 类型时为 { apiUrl, method, header, body } 的 JSON 字符串
  sampleResult?: string // 结果样例 JSON 字符串，只保留第一行
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  cacheTime?: number // 结果缓存时长，单位：秒；0 或空不缓存
  version?: number // 乐观锁版本号，修改时必须带回
  params?: AjDataSetParam[] // 查询参数：按编号比对，带回原编号的修改，没有编号的新增，未提交的删除
  transforms?: AjDataSetTransform[] // 数据转换：按编号比对，同查询参数
}

/** 数据集分页 Request VO */
export interface AjDataSetPageReqVO extends PageParam {
  code?: string // 数据集编码，模糊匹配
  name?: string // 数据集名称，模糊匹配
  sourceCode?: string // 数据源编码
  type?: string // 数据集类型，参见 AjDataSetTypeEnum 枚举
}

/** 数据集按编码查询 Response VO（设计器用，最少披露） */
export interface AjDataSetCodeRespVO {
  code: string // 数据集编码
  name: string // 数据集名称
  description?: string // 数据集描述
  type: string // 数据集类型，参见 AjDataSetTypeEnum 枚举
  sampleFields?: string[] // 样例字段：结果样例第一行的字段名
  dataSetParams?: {
    name: string // 参数名
    description?: string // 参数描述
    type?: string // 参数类型
    sampleValue?: string // 示例值
    required: boolean // 是否必填
  }[] // 查询参数，不含校验脚本
}

/** 数据集测试预览 Request VO */
export interface AjDataSetTestReqVO {
  id?: number // 修改已有数据集时传入：没有脚本权限、脚本未改动时也能测试预览
  type: string // 数据集类型，参见 AjDataSetTypeEnum 枚举
  sourceCode?: string // 数据源编码；http 类型不需要
  query?: string // 查询内容：sql 类型为查询 SQL，http 类型为请求信息 JSON
  params: AjDataSetParam[] // 查询参数
  transforms: AjDataSetTransform[] // 数据转换
}

/** 数据集测试预览 Response VO */
export interface AjDataSetTestRespVO extends PageResult<Record<string, any>[]> {
  columns?: string[] // SQL 结果集的列名，仅关系型数据源返回，零行时也返回
}

/** 数据集参数校验 Request VO：整行参数提交（同源），作为 JS 校验规则 verification(data) 的入参 */
export interface AjDataSetParamVerifyReqVO {
  setCode?: string // 数据集编码
  name?: string // 参数名
  description?: string // 参数描述
  type?: string // 参数类型
  sampleValue?: string // 示例值
  required?: boolean // 是否必填
  validationScript: string // 校验脚本（JS）
  sort?: number // 排序
}

/** 数据集复制 Request VO */
export interface AjDataSetCopyReqVO {
  id: number // 被复制的数据集编号
  code: string // 新数据集编码
  name: string // 新数据集名称
}

/** 数据集导入 Response VO */
export interface AjDataSetImportRespVO {
  createCodes: string[] // 新建的数据集编码
  existCodes: string[] // 编码已存在、跳过的数据集编码
}

/** 查询数据集分页 */
export const getDataSetPage = async (params: AjDataSetPageReqVO) => {
  return await request.get<PageResult<AjDataSetRespVO[]>>({
    url: '/report/aj/data-set/page',
    params
  })
}

/** 查询数据集详情（连同参数、转换） */
export const getDataSet = async (id: number) => {
  return await request.get<AjDataSetRespVO>({ url: '/report/aj/data-set/get', params: { id } })
}

/** 新增数据集，返回 id */
export const createDataSet = async (data: AjDataSetSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-set/create', data })
}

/** 更新数据集 */
export const updateDataSet = async (data: AjDataSetSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/data-set/update', data })
}

/** 删除数据集 */
export const deleteDataSet = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/data-set/delete', params: { id } })
}

/** 批量删除数据集 */
export const deleteDataSetList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/data-set/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 复制数据集 */
export const copyDataSet = async (data: AjDataSetCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-set/copy', data })
}

/** 测试预览：list 为取数结果行，total 只有分页取数时有值，否则为 0 */
export const testDataSet = async (data: AjDataSetTestReqVO) => {
  return await request.post<AjDataSetTestRespVO>({
    url: '/report/aj/data-set/test',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

/** 校验参数的 JS 规则；通过时返回校验结果（真值或替换后的文本），不通过时返回空 */
export const verifyDataSetParam = async (data: AjDataSetParamVerifyReqVO) => {
  return await request.post<string | boolean | null>({
    url: '/report/aj/data-set/verify-param',
    data
  })
}

/** 查询数据集精简列表（仅开启项）：只含 id、code、name、description、type */
export const getSimpleDataSetList = async () => {
  return await request.get<AjDataSetRespVO[]>({ url: '/report/aj/data-set/simple-list' })
}

/** 按编码查询数据集（设计器用） */
export const getDataSetByCode = async (setCode: string) => {
  return await request.get<AjDataSetCodeRespVO>({
    url: '/report/aj/data-set/get-by-code',
    params: { setCode }
  })
}

/** 导出数据集定义（JSON，同大屏 ZIP 里的 dataset.json），返回 Blob */
export const exportDataSet = async (ids: number[]) => {
  return await request.download<Blob>({
    url: '/report/aj/data-set/export',
    params: { ids: ids.join(',') }
  })
}

/** 导入数据集定义（JSON），表单字段 file；编码已存在的跳过 */
export const importDataSet = async (file: File | Blob) => {
  const data = new FormData()
  data.append('file', file)
  return await request.upload<IResponse<AjDataSetImportRespVO>>({
    url: '/report/aj/data-set/import',
    data
  })
}
