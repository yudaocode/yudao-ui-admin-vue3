import request from '@/config/axios'

/** 商品 SPU 分页 Request VO */
export interface ProductSpuPageReqVO extends PageParam {
  name?: string // 商品名称
  tabType?: number // 前端请求的tab类型
  categoryId?: number // 商品分类编号
  createTime?: string[] // 创建时间
}

/** 商品 SPU Response VO */
export interface ProductSpuRespVO {
  id: number // 商品 SPU 编号
  name: string // 商品名称
  keyword: string // 关键字
  introduction: string // 商品简介
  description: string // 商品详情
  categoryId: number // 商品分类编号
  brandId: number // 商品品牌编号
  picUrl: string // 商品封面图
  sliderPicUrls: string[] // 商品轮播图
  sort: number // 排序字段
  status: number // 商品状态
  createTime: Date // 商品创建时间
  specType: boolean // 规格类型
  price: number // 商品价格
  marketPrice: number // 市场价，单位使用：分
  costPrice: number // 成本价，单位使用：分
  stock: number // 商品库存
  skus?: ProductSkuRespVO[] // SKU 数组
  deliveryTypes: number[] // 配送方式数组
  deliveryTemplateId: number // 物流配置模板编号
  giveIntegral: number // 赠送积分
  subCommissionType: boolean // 分销类型
  salesCount: number // 商品销量
  virtualSalesCount?: number // 虚拟销量
  browseCount: number // 浏览量
}

/** 商品 SKU Response VO */
export interface ProductSkuRespVO {
  id: number // 主键
  name: string // 商品 SKU 名字
  price: number // 销售价格，单位：分
  marketPrice?: number // 市场价
  costPrice?: number // 成本价
  barCode?: string // 条形码
  picUrl: string // 图片地址
  stock: number // 库存
  weight?: number // 商品重量，单位：kg 千克
  volume?: number // 商品体积，单位：m^3 立方米
  firstBrokeragePrice?: number // 一级分销的佣金，单位：分
  secondBrokeragePrice?: number // 二级分销的佣金，单位：分
  properties?: ProductSkuSavePropertyReqVO[] // 属性数组
}

/** 商品属性 */
export interface ProductSkuSavePropertyReqVO {
  propertyId?: number // 属性编号
  propertyName?: string // 属性名字
  valueId?: number // 属性值编号
  valueName?: string // 属性值名字
}

/** 商品 SPU 新增/更新 Request VO */
export interface ProductSpuSaveReqVO {
  id?: number // 商品编号
  name: string // 商品名称
  keyword: string // 关键字
  introduction: string // 商品简介
  description: string // 商品详情
  categoryId: number // 商品分类编号
  brandId: number // 商品品牌编号
  picUrl: string // 商品封面图
  sliderPicUrls?: string[] // 商品轮播图
  sort: number // 排序字段
  specType: boolean // 规格类型
  deliveryTypes: number[] // 配送方式数组
  deliveryTemplateId?: number // 物流配置模板编号
  giveIntegral: number // 赠送积分
  subCommissionType: boolean // 分销类型
  virtualSalesCount?: number // 虚拟销量
  salesCount?: number // 商品销量
  browseCount?: number // 浏览量
  skus?: ProductSkuSaveReqVO[] // SKU 数组
}

/** 商品 SKU 创建/更新 Request VO */
export interface ProductSkuSaveReqVO {
  name: string // 商品 SKU 名字
  price: number // 销售价格，单位：分
  marketPrice?: number // 市场价
  costPrice?: number // 成本价
  barCode?: string // 条形码
  picUrl: string // 图片地址
  stock: number // 库存
  weight?: number // 商品重量，单位：kg 千克
  volume?: number // 商品体积，单位：m^3 立方米
  firstBrokeragePrice?: number // 一级分销的佣金，单位：分
  secondBrokeragePrice?: number // 二级分销的佣金，单位：分
  properties?: ProductSkuSavePropertyReqVO[] // 属性数组
}

/** 商品 SPU 状态更新 Request VO */
export interface ProductSpuUpdateStatusReqVO {
  id: number // 商品编号
  status: number // 商品状态
}

/** 商品 SPU 精简 Response VO */
export interface ProductSpuSimpleRespVO {
  id: number // 主键
  name: string // 商品名称
  price: number // 商品价格，单位使用：分
  marketPrice: number // 商品市场价，单位使用：分
  costPrice: number // 商品成本价，单位使用：分
  stock: number // 商品库存
  salesCount: number // 商品销量
  virtualSalesCount: number // 商品虚拟销量
  browseCount: number // 商品浏览量
}

export interface GiveCouponTemplate {
  id?: number
  name?: string // 优惠券名称
}

/** 查询商品 SPU 分页 */
export const getSpuPage = async (params: ProductSpuPageReqVO) => {
  return await request.get<PageResult<ProductSpuRespVO>>({ url: '/product/spu/page', params })
}

/** 查询商品 SPU 各 Tab 数量（支持按 name/categoryId/createTime 筛选） */
export const getSpuCount = async (params?: ProductSpuPageReqVO) => {
  return await request.get<Record<number, number>>({ url: '/product/spu/get-count', params })
}

/** 新增商品 SPU */
export const createSpu = async (data: ProductSpuSaveReqVO) => {
  return await request.post<number>({ url: '/product/spu/create', data })
}

/** 更新商品 SPU */
export const updateSpu = async (data: ProductSpuSaveReqVO) => {
  return await request.put<boolean>({ url: '/product/spu/update', data })
}

/** 更新商品 SPU 状态 */
export const updateSpuStatus = async (data: ProductSpuUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/product/spu/update-status', data })
}

/** 查询商品 SPU 详情 */
export const getSpuDetail = async (id: number) => {
  return await request.get<ProductSpuRespVO | null>({ url: '/product/spu/get-detail?id=' + id })
}

/** 查询商品 SPU 详情列表 */
export const getSpuList = (ids: number[]) => {
  return request.get<ProductSpuRespVO[]>({ url: `/product/spu/list?spuIds=${ids}` })
}

/** 删除商品 SPU */
export const deleteSpu = async (id: number) => {
  return await request.delete<boolean>({ url: '/product/spu/delete?id=' + id })
}

/** 导出商品 SPU Excel */
export const exportSpu = async (params: ProductSpuPageReqVO) => {
  return await request.download({ url: '/product/spu/export-excel', params })
}

/** 查询商品 SPU 精简列表 */
export const getSimpleSpuList = async () => {
  return await request.get<ProductSpuSimpleRespVO[]>({ url: '/product/spu/list-all-simple' })
}
