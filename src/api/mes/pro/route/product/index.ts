import request from '@/config/axios'

/** MES 工艺路线产品新增/修改 Request VO */
export interface MesProRouteProductSaveReqVO {
  id?: number // 编号
  routeId: number // 工艺路线编号
  itemId: number // 产品物料编号
  quantity?: number // 生产数量
  productionTime?: number // 生产用时
  timeUnitType?: string // 时间单位
  remark?: string // 备注
}

/** MES 工艺路线产品 Response VO */
export interface MesProRouteProductRespVO {
  id: number // 编号
  routeId: number // 工艺路线编号
  itemId: number // 产品物料编号
  itemCode?: string // 产品物料编码
  itemName?: string // 产品物料名称
  specification?: string // 规格型号
  unitName?: string // 单位名称
  quantity?: number // 生产数量
  productionTime?: number // 生产用时
  timeUnitType?: string // 时间单位
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 按工艺路线查询产品列表 */
export const getRouteProductListByRoute = async (routeId: number) => {
  return await request.get<MesProRouteProductRespVO[]>({
    url: `/mes/pro/route-product/list-by-route?routeId=` + routeId
  })
}

/** 查询工艺路线产品 */
export const getRouteProduct = async (id: number) => {
  return await request.get<MesProRouteProductRespVO>({ url: `/mes/pro/route-product/get?id=` + id })
}

/** 新增工艺路线产品 */
export const createRouteProduct = async (data: MesProRouteProductSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/route-product/create`, data })
}

/** 更新工艺路线产品 */
export const updateRouteProduct = async (data: MesProRouteProductSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/route-product/update`, data })
}

/** 删除工艺路线产品 */
export const deleteRouteProduct = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/route-product/delete?id=` + id })
}
