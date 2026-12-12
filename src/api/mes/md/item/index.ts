import request from '@/config/axios'

/** MES 物料产品分页 Request VO */
export interface MesMdItemPageReqVO extends PageParam {
  code?: string // 物料编码
  name?: string // 物料名称
  itemTypeId?: number // 物料分类编号
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 物料产品新增/修改 Request VO */
export interface MesMdItemSaveReqVO {
  id?: number // 物料编号
  code: string // 物料编码
  name: string // 物料名称
  specification?: string // 规格型号
  unitMeasureId: number // 计量单位编号
  itemTypeId: number // 物料分类编号
  safeStockFlag?: boolean // 是否启用安全库存
  minStock?: number // 最低库存量
  maxStock?: number // 最高库存量
  highValue?: boolean // 是否高值物料
  batchFlag?: boolean // 是否启用批次管理
  remark?: string // 备注
}

/** MES 物料产品 Response VO */
export interface MesMdItemRespVO {
  id: number // 物料编号
  code: string // 物料编码
  name: string // 物料名称
  specification?: string // 规格型号
  unitMeasureId: number // 计量单位编号
  unitMeasureName?: string // 计量单位名称
  itemTypeId: number // 物料分类编号
  itemTypeName: string // 物料分类名称
  itemOrProduct?: string // 物料/产品标识
  status: number // 状态
  safeStockFlag?: boolean // 是否启用安全库存
  minStock?: number // 最低库存量
  maxStock?: number // 最高库存量
  highValue?: boolean // 是否高值物料
  batchFlag?: boolean // 是否启用批次管理
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** MES 物料导入 Response VO */
export interface MesMdItemImportRespVO {
  createCodes: string[] // 创建成功的物料编码数组
  updateCodes: string[] // 更新成功的物料编码数组
  failureCodes: Record<string, string> // 导入失败的物料集合，key 为物料编码，value 为失败原因
}

/** 查询物料产品分页 */
export const getItemPage = async (params: MesMdItemPageReqVO) => {
  return await request.get<PageResult<MesMdItemRespVO[]>>({ url: `/mes/md/item/page`, params })
}

/** 查询物料产品 */
export const getItem = async (id: number) => {
  return await request.get<MesMdItemRespVO>({ url: `/mes/md/item/get?id=` + id })
}

/** 新增物料产品 */
export const createItem = async (data: MesMdItemSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/item/create`, data })
}

/** 更新物料产品 */
export const updateItem = async (data: MesMdItemSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/item/update`, data })
}

/** 更新物料产品状态 */
export const updateItemStatus = async (id: number, status: number) => {
  return await request.put<boolean>({ url: `/mes/md/item/update-status`, params: { id, status } })
}

/** 删除物料产品 */
export const deleteItem = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/item/delete?id=` + id })
}

/** 导出物料产品 Excel */
export const exportItem = async (params: MesMdItemPageReqVO) => {
  return await request.download({ url: `/mes/md/item/export-excel`, params })
}

/** 下载物料导入模板 */
export const importItemTemplate = async () => {
  return await request.download({ url: `/mes/md/item/get-import-template` })
}

/** 导入物料 */
export const importItem = async (file: File, updateSupport: boolean) => {
  return await request.post<MesMdItemImportRespVO>({
    url: '/mes/md/item/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
