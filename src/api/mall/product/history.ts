import request from '@/config/axios'

/** 商品浏览记录分页 Request VO */
export interface ProductBrowseHistoryPageReqVO extends PageParam {
  sortingFields?: { field: string; order: string }[] // 排序字段
  userId?: number // 用户编号
  userDeleted?: boolean // 用户是否删除
  spuId?: number // 商品 SPU 编号
  createTime?: string[] // 创建时间
}

/** 商品浏览记录 Response VO */
export interface ProductBrowseHistoryRespVO {
  id: number // 编号
  spuId: number // 商品 SPU 编号
  spuName?: string // 商品 SPU 名称
  picUrl?: string // 商品封面图
  price?: number // 商品单价
  salesCount?: number // 商品销量
  stock?: number // 库存
}

/** 获得商品浏览记录分页 */
export const getBrowseHistoryPage = async (params: ProductBrowseHistoryPageReqVO) => {
  return await request.get<PageResult<ProductBrowseHistoryRespVO[]>>({
    url: '/product/browse-history/page',
    params
  })
}
