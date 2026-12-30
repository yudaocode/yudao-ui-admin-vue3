import request from '@/config/axios'

/** MES 物料产品分类列表 Request VO */
export interface MesMdItemTypeListReqVO {
  name?: string // 分类名称
  status?: number // 状态
}

/** MES 物料产品分类新增/修改 Request VO */
export interface MesMdItemTypeSaveReqVO {
  id?: number // 分类编号
  parentId: number // 父分类编号
  code: string // 分类编码
  name: string // 分类名称
  itemOrProduct: string // 物料/产品标识
  sort: number // 显示排序
  status: number // 状态
  remark?: string // 备注
}

/** MES 物料产品分类 Response VO */
export interface MesMdItemTypeRespVO {
  id: number // 分类编号
  parentId: number // 父分类编号
  code: string // 分类编码
  name: string // 分类名称
  itemOrProduct: string // 物料/产品标识
  sort?: number // 显示排序
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询物料产品分类列表 */
export const getItemTypeList = async (params?: MesMdItemTypeListReqVO) => {
  return await request.get<MesMdItemTypeRespVO[]>({ url: `/mes/md/item-type/list`, params })
}

/** 查询物料产品分类精简列表 */
export const getSimpleItemTypeList = async (status?: number) => {
  return await request.get<MesMdItemTypeRespVO[]>({
    url: `/mes/md/item-type/simple-list`,
    params: { status }
  })
}

/** 查询物料产品分类 */
export const getItemType = async (id: number) => {
  return await request.get<MesMdItemTypeRespVO>({ url: `/mes/md/item-type/get?id=` + id })
}

/** 新增物料产品分类 */
export const createItemType = async (data: MesMdItemTypeSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/item-type/create`, data })
}

/** 更新物料产品分类 */
export const updateItemType = async (data: MesMdItemTypeSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/item-type/update`, data })
}

/** 删除物料产品分类 */
export const deleteItemType = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/item-type/delete?id=` + id })
}
