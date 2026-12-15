import request from '@/config/axios'

/** FMS 科目列表 Request VO */
export interface FmsSubjectListReqVO {
  accountSetId: number // 账套编号
  type?: number // 科目类型，参见 FmsSubjectTypeEnum 枚举
}

/** FMS 科目新增/修改 Request VO */
export interface FmsSubjectSaveReqVO {
  id?: number // 科目编号
  accountSetId: number // 账套编号
  code: string // 科目编码
  name: string // 科目名称
  parentId: number // 上级科目编号
  type: number // 科目类型，参见 FmsSubjectTypeEnum 枚举
  category: number // 科目类别，参见 FmsSubjectCategoryEnum 枚举
  balanceDirection: number // 余额方向，参见 FmsDebitCreditDirectionEnum 枚举
  auxiliaryTypeIds: number[] // 辅助核算类别编号数组
  currencyIds: number[] // 外币核算币别编号数组
  quantityAccounting: boolean // 是否启用数量核算
  quantityUnit?: string // 数量单位
  cash: boolean // 是否现金及现金等价物
  migrateParentData?: boolean // 是否迁移上级科目历史数据
  auxiliaryMappings?: {
    typeId: number // 辅助核算类别编号
    itemId: number // 辅助核算项目编号
  }[] // 辅助核算历史数据迁移项目数组
}

/** FMS 科目状态更新 Request VO */
export interface FmsSubjectStatusReqVO {
  accountSetId: number // 账套编号
  ids: number[] // 科目编号数组
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** FMS 科目 Response VO */
export interface FmsSubjectRespVO {
  id: number // 科目编号
  accountSetId: number // 账套编号
  code: string // 科目编码
  name: string // 科目名称
  parentId: number // 上级科目编号
  type: number // 科目类型，参见 FmsSubjectTypeEnum 枚举
  category: number // 科目类别，参见 FmsSubjectCategoryEnum 枚举
  balanceDirection: number // 余额方向，参见 FmsDebitCreditDirectionEnum 枚举
  auxiliaryTypeIds: number[] // 辅助核算类别编号数组
  currencyIds: number[] // 外币核算币别编号数组
  quantityAccounting: boolean // 是否启用数量核算
  quantityUnit?: string // 数量单位
  cash: boolean // 是否现金及现金等价物
  status: number // 状态，参见 CommonStatusEnum 枚举
  level: number // 层级
  auxiliaryTypeNames?: string[] // 辅助核算类别名称数组
  createTime: Date // 创建时间
  children?: FmsSubjectRespVO[] // 子级科目数组，由前端按需生成
}

/** FMS 科目使用情况 Response VO */
export interface FmsSubjectUsageRespVO {
  childCount: number // 下级科目数量
  voucherEntryCount: number // 凭证分录数量
  initialBalanceCount: number // 初始余额数量
  auxiliaryCombinationCount: number // 辅助核算组合数量
  quantityDataCount: number // 包含数量数据的记录数量
  used: boolean // 是否已被业务使用
}

/** FMS 科目导入结果 Response VO */
export interface FmsSubjectImportRespVO {
  totalCount: number // 总数量
  successSubjectCodes: string[] // 成功科目编码数组
  failureReasons: Record<string, string> // 失败原因 Map
}

/** 查询科目列表 */
export const getSubjectList = async (params: FmsSubjectListReqVO) => {
  return await request.get<FmsSubjectRespVO[]>({ url: '/fms/config/subject/list', params })
}

/** 查询科目精简列表 */
export const getSimpleSubjectList = async (params: FmsSubjectListReqVO) => {
  return await request.get<FmsSubjectRespVO[]>({ url: '/fms/config/subject/simple-list', params })
}

/** 查询科目 */
export const getSubject = async (accountSetId: number, id: number) => {
  return await request.get<FmsSubjectRespVO>({
    url: '/fms/config/subject/get',
    params: { accountSetId, id }
  })
}

/** 查询科目使用情况 */
export const getSubjectUsage = async (accountSetId: number, id: number) => {
  return await request.get<FmsSubjectUsageRespVO>({
    url: '/fms/config/subject/get-usage',
    params: { accountSetId, id }
  })
}

/** 新增科目 */
export const createSubject = async (data: FmsSubjectSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/subject/create', data })
}

/** 更新科目 */
export const updateSubject = async (data: FmsSubjectSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/subject/update', data })
}

/** 批量删除科目 */
export const deleteSubjectList = async (accountSetId: number, ids: number[]) => {
  return await request.delete<boolean>({
    url: '/fms/config/subject/delete-list',
    data: { accountSetId, ids }
  })
}

/** 更新科目状态 */
export const updateSubjectStatus = async (data: FmsSubjectStatusReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/subject/update-status', data })
}

/** 导出科目 Excel */
export const exportSubject = async (params: FmsSubjectListReqVO) => {
  return await request.download<Blob>({ url: '/fms/config/subject/export-excel', params })
}

/** 下载科目导入模板 */
export const getSubjectImportTemplate = async () => {
  return await request.download<Blob>({ url: '/fms/config/subject/get-import-template' })
}

/** 导入科目 */
export const importSubject = async (accountSetId: number, file: File) => {
  const data = new FormData()
  data.append('accountSetId', String(accountSetId))
  data.append('file', file)
  return await request.post<FmsSubjectImportRespVO>({
    url: '/fms/config/subject/import',
    data,
    headersType: 'multipart/form-data'
  })
}
