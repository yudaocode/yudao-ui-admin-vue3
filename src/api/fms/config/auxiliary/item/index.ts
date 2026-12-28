import request from '@/config/axios'

/** FMS 辅助核算项目分页 Request VO */
export interface FmsAuxiliaryItemPageReqVO extends PageParam {
  accountSetId: number // 账套编号
  auxiliaryTypeId: number // 辅助核算类别编号
  search?: string // 关键词，匹配编码或名称
}

/** FMS 辅助核算项目新增/修改 Request VO */
export interface FmsAuxiliaryItemSaveReqVO {
  id?: number // 编号
  accountSetId: number // 账套编号
  auxiliaryTypeId: number // 辅助核算类别编号
  code: string // 编码
  name: string // 名称
  remark?: string // 备注
  specification?: string // 规格
  unit?: string // 单位
}

/** FMS 辅助核算项目 Response VO */
export interface FmsAuxiliaryItemRespVO {
  id: number // 编号
  accountSetId: number // 账套编号
  auxiliaryTypeId: number // 辅助核算类别编号
  code: string // 编码
  name: string // 名称
  remark?: string // 备注
  specification?: string // 规格
  unit?: string // 单位
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** FMS 辅助核算项目导入结果 Response VO */
export interface FmsAuxiliaryItemImportRespVO {
  totalCount: number // 总数量
  successItemCodes: string[] // 成功编码数组
  failureReasons: Record<string, string> // 失败原因 Map
}

/** 查询辅助核算项目分页 */
export const getAuxiliaryItemPage = async (params: FmsAuxiliaryItemPageReqVO) => {
  return await request.get<PageResult<FmsAuxiliaryItemRespVO>>({
    url: '/fms/config/auxiliary-item/page',
    params
  })
}

/** 查询辅助核算项目 */
export const getAuxiliaryItem = async (accountSetId: number, id: number) => {
  return await request.get<FmsAuxiliaryItemRespVO>({
    url: '/fms/config/auxiliary-item/get',
    params: { accountSetId, id }
  })
}

/** 查询辅助核算项目精简列表 */
export const getSimpleAuxiliaryItemList = async (
  accountSetId: number,
  auxiliaryTypeId: number,
  status?: number
) => {
  return await request.get<FmsAuxiliaryItemRespVO[]>({
    url: '/fms/config/auxiliary-item/simple-list',
    params: { accountSetId, auxiliaryTypeId, status }
  })
}

/** 新增辅助核算项目 */
export const createAuxiliaryItem = async (data: FmsAuxiliaryItemSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/auxiliary-item/create', data })
}

/** 更新辅助核算项目 */
export const updateAuxiliaryItem = async (data: FmsAuxiliaryItemSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/auxiliary-item/update', data })
}

/** 批量删除辅助核算项目 */
export const deleteAuxiliaryItemList = async (accountSetId: number, ids: number[]) => {
  return await request.delete<boolean>({
    url: '/fms/config/auxiliary-item/delete-list',
    params: { accountSetId, ids: ids.join(',') }
  })
}

/** 更新辅助核算项目状态 */
export const updateAuxiliaryItemStatus = async (
  accountSetId: number,
  id: number,
  status: number
) => {
  return await request.put<boolean>({
    url: '/fms/config/auxiliary-item/update-status',
    data: { accountSetId, id, status }
  })
}

/** 导出辅助核算项目 Excel */
export const exportAuxiliaryItem = async (params: FmsAuxiliaryItemPageReqVO) => {
  return await request.download<Blob>({ url: '/fms/config/auxiliary-item/export-excel', params })
}

/** 下载辅助核算项目导入模板 */
export const getAuxiliaryItemImportTemplate = async (type: number) => {
  return await request.download<Blob>({
    url: '/fms/config/auxiliary-item/get-import-template',
    params: { type }
  })
}

/** 导入辅助核算项目 */
export const importAuxiliaryItem = async (
  accountSetId: number,
  auxiliaryTypeId: number,
  file: File
) => {
  const data = new FormData()
  data.append('accountSetId', String(accountSetId))
  data.append('auxiliaryTypeId', String(auxiliaryTypeId))
  data.append('file', file)
  return await request.post<FmsAuxiliaryItemImportRespVO>({
    url: '/fms/config/auxiliary-item/import',
    data,
    headersType: 'multipart/form-data'
  })
}
