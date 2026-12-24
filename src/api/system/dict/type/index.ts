import request from '@/config/axios'

/** 字典类型分页 Request VO */
export interface DictTypePageReqVO extends PageParam {
  name?: string // 字典类型名称，模糊匹配
  type?: string // 字典类型，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
  createTime?: string[] // 创建时间
}

/** 字典类型创建/修改 Request VO */
export interface DictTypeSaveReqVO {
  id?: number // 字典类型编号
  name: string // 字典名称
  type: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举类
  remark?: string // 备注
}

/** 字典类型信息 Response VO */
export interface DictTypeRespVO {
  id: number // 字典类型编号
  name: string // 字典名称
  type: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举类
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 字典类型精简信息 Response VO */
export interface DictTypeSimpleRespVO {
  id: number // 字典类型编号
  name: string // 字典类型名称
  type: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举类
}

/** 查询字典类型精简列表 */
export const getSimpleDictTypeList = async () => {
  return await request.get<DictTypeSimpleRespVO[]>({ url: '/system/dict-type/simple-list' })
}

/** 查询字典类型分页 */
export const getDictTypePage = async (params: DictTypePageReqVO) => {
  return await request.get<PageResult<DictTypeRespVO>>({ url: '/system/dict-type/page', params })
}

/** 查询字典类型 */
export const getDictType = async (id: number) => {
  return await request.get<DictTypeRespVO>({ url: '/system/dict-type/get?id=' + id })
}

/** 新增字典类型 */
export const createDictType = async (data: DictTypeSaveReqVO) => {
  return await request.post<number>({ url: '/system/dict-type/create', data })
}

/** 更新字典类型 */
export const updateDictType = async (data: DictTypeSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/dict-type/update', data })
}

/** 删除字典类型 */
export const deleteDictType = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/dict-type/delete?id=' + id })
}

/** 批量删除字典类型 */
export const deleteDictTypeList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/dict-type/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出字典类型 Excel */
export const exportDictType = async (params: DictTypePageReqVO) => {
  return await request.download<Blob>({ url: '/system/dict-type/export-excel', params })
}
