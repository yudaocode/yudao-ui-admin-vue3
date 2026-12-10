import request from '@/config/axios'

/** 字典数据分页 Request VO */
export interface DictDataPageReqVO extends PageParam {
  label?: string // 字典标签
  dictType?: string // 字典类型，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举
}

/** 字典数据创建/修改 Request VO */
export interface DictDataSaveReqVO {
  id?: number // 字典数据编号
  sort: number // 显示顺序
  label: string // 字典标签
  value: string // 字典值
  dictType: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举
  colorType?: string // 颜色类型，default、primary、success、info、warning、danger
  cssClass?: string // css 样式
  remark?: string // 备注
}

/** 字典数据信息 Response VO */
export interface DictDataRespVO {
  id: number // 字典数据编号
  sort: number // 显示顺序
  label: string // 字典标签
  value: string // 字典值
  dictType: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举
  colorType?: string // 颜色类型，default、primary、success、info、warning、danger
  cssClass?: string // css 样式
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 字典数据精简 Response VO */
export interface DictDataSimpleRespVO {
  dictType: string // 字典类型
  value: string // 字典键值
  label: string // 字典标签
  colorType?: string // 颜色类型，default、primary、success、info、warning、danger
  cssClass?: string // css 样式
}

/** 查询字典数据精简列表 */
export const getSimpleDictDataList = async () => {
  return await request.get<DictDataSimpleRespVO[]>({ url: '/system/dict-data/simple-list' })
}

/** 查询字典数据分页 */
export const getDictDataPage = async (params: DictDataPageReqVO) => {
  return await request.get<PageResult<DictDataRespVO[]>>({ url: '/system/dict-data/page', params })
}

/** 查询字典数据 */
export const getDictData = async (id: number) => {
  return await request.get<DictDataRespVO>({ url: '/system/dict-data/get?id=' + id })
}

/** 根据字典类型查询字典数据 */
export const getDictDataByType = (dictType: string) => {
  return request.get({ url: '/system/dict-data/type?type=' + dictType })
}

/** 新增字典数据 */
export const createDictData = async (data: DictDataSaveReqVO) => {
  return await request.post<number>({ url: '/system/dict-data/create', data })
}

/** 更新字典数据 */
export const updateDictData = async (data: DictDataSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/dict-data/update', data })
}

/** 删除字典数据 */
export const deleteDictData = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/dict-data/delete?id=' + id })
}

/** 批量删除字典数据 */
export const deleteDictDataList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/dict-data/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出字典数据 Excel */
export const exportDictData = async (params: DictDataPageReqVO) => {
  return await request.download<Blob>({ url: '/system/dict-data/export-excel', params })
}
