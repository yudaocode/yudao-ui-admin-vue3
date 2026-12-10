import request from '@/config/axios'

/** MES 产品BOM分页 Request VO */
export interface MesMdProductBomPageReqVO extends PageParam {
  itemId: number // 物料产品ID
  status?: number // 是否启用
}

/** MES 产品BOM新增/修改 Request VO */
export interface MesMdProductBomSaveReqVO {
  id?: number // BOM编号
  itemId: number // 物料产品ID
  bomItemId: number // BOM物料ID
  quantity: number // 物料使用比例
  status?: number // 是否启用
  remark?: string // 备注
}

/** MES 产品BOM Response VO */
export interface MesMdProductBomRespVO {
  id: number // BOM编号
  itemId: number // 物料产品ID
  bomItemId: number // BOM物料ID
  quantity: number // 物料使用比例
  status?: number // 是否启用
  remark?: string // 备注
  createTime: Date // 创建时间
  bomItemCode?: string // BOM物料编码
  bomItemName?: string // BOM物料名称
  bomItemSpecification?: string // BOM物料规格
  unitMeasureName?: string // 计量单位名称
  itemOrProduct?: string // 产品物料标识
}

/** 新增产品BOM */
export const createProductBom = async (data: MesMdProductBomSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/product-bom/create`, data })
}

/** 更新产品BOM */
export const updateProductBom = async (data: MesMdProductBomSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/product-bom/update`, data })
}

/** 删除产品BOM */
export const deleteProductBom = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/product-bom/delete?id=` + id })
}

/** 查询产品BOM */
export const getProductBom = async (id: number) => {
  return await request.get<MesMdProductBomRespVO>({ url: `/mes/md/product-bom/get?id=` + id })
}

/** 查询产品BOM分页 */
export const getProductBomPage = async (params: MesMdProductBomPageReqVO) => {
  return await request.get<PageResult<MesMdProductBomRespVO[]>>({
    url: `/mes/md/product-bom/page`,
    params
  })
}

/** 按物料产品编号查询产品BOM列表 */
export const getProductBomListByItemId = async (itemId: number) => {
  return await request.get<MesMdProductBomRespVO[]>({
    url: `/mes/md/product-bom/list-by-item-id?itemId=` + itemId
  })
}
