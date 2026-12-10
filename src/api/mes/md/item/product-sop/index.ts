import request from '@/config/axios'

/** MES 产品SOP分页 Request VO */
export interface MesMdProductSopPageReqVO extends PageParam {
  itemId?: number // 物料产品ID
  title?: string // 标题
}

/** MES 产品SOP新增/修改 Request VO */
export interface MesMdProductSopSaveReqVO {
  id?: number // SOP编号
  itemId: number // 物料产品ID
  sort: number // 排列顺序
  processId?: number // 工序ID
  title: string // 标题
  description?: string // 详细描述
  url?: string // 图片地址
  remark?: string // 备注
}

/** MES 产品SOP Response VO */
export interface MesMdProductSopRespVO {
  id: number // SOP编号
  itemId: number // 物料产品ID
  sort: number // 排列顺序
  processId?: number // 工序ID
  title: string // 标题
  description?: string // 详细描述
  url?: string // 图片地址
  remark?: string // 备注
  createTime: Date // 创建时间
  processCode?: string // 工序编号
  processName?: string // 工序名称
}

/** 新增产品SOP */
export const createProductSop = async (data: MesMdProductSopSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/product-sop/create`, data })
}

/** 更新产品SOP */
export const updateProductSop = async (data: MesMdProductSopSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/product-sop/update`, data })
}

/** 删除产品SOP */
export const deleteProductSop = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/product-sop/delete?id=` + id })
}

/** 查询产品SOP */
export const getProductSop = async (id: number) => {
  return await request.get<MesMdProductSopRespVO>({ url: `/mes/md/product-sop/get?id=` + id })
}

/** 查询产品SOP分页 */
export const getProductSopPage = async (params: MesMdProductSopPageReqVO) => {
  return await request.get<PageResult<MesMdProductSopRespVO[]>>({
    url: `/mes/md/product-sop/page`,
    params
  })
}

/** 按物料产品编号查询产品SOP列表 */
export const getProductSopListByItemId = async (itemId: number) => {
  return await request.get<MesMdProductSopRespVO[]>({
    url: `/mes/md/product-sop/list-by-item-id?itemId=` + itemId
  })
}
