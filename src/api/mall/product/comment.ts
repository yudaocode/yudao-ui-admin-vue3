import request from '@/config/axios'
import type { ProductSkuSavePropertyReqVO } from '@/api/mall/product/spu'

/** 商品评价分页 Request VO */
export interface ProductCommentPageReqVO extends PageParam {
  userNickname?: string // 评价人名称
  orderId?: number // 交易订单编号
  spuId?: number // 商品SPU编号
  spuName?: string // 商品SPU名称
  scores?: number // 评分星级 1-5 分
  replyStatus?: boolean // 商家是否回复
  createTime?: string[] // 创建时间
}

/** 商品评价 Response VO */
export interface ProductCommentRespVO {
  id: number // 订单项编号
  userId: number // 评价人
  userNickname: string // 评价人名称
  userAvatar: string // 评价人头像
  anonymous: boolean // 是否匿名
  orderId: number // 交易订单编号
  orderItemId: number // 评价订单项
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  spuName: string // 商品 SPU 名称
  skuPicUrl?: string // 商品 SKU 图片地址
  skuProperties?: ProductSkuSavePropertyReqVO[] // 商品 SKU 规格值数组
  visible: boolean // 是否可见
  scores: number // 评分星级 1-5 分
  descriptionScores: number // 描述星级 1-5 分
  benefitScores: number // 服务星级 1-5 分
  content: string // 评论内容
  picUrls: string[] // 评论图片地址数组，以逗号分隔最多上传 9 张
  replyStatus: boolean // 商家是否回复
  replyUserId?: number // 回复管理员编号
  replyContent?: string // 商家回复内容
  replyTime?: Date // 商家回复时间
  createTime: Date // 创建时间
}

/** 商品评价创建 Request VO */
export interface ProductCommentCreateReqVO {
  userNickname: string // 评价人名称
  userAvatar: string // 评价人头像
  skuId: number // 商品 SKU 编号
  descriptionScores: number // 描述星级 1-5 分
  benefitScores: number // 服务星级 1-5 分
  content: string // 评论内容
  picUrls?: string[] // 评论图片地址数组，以逗号分隔最多上传 9 张
}

/** 商品评价可见修改 Request VO */
export interface ProductCommentUpdateVisibleReqVO {
  id: number // 评价编号
  visible: boolean // 是否可见
}

/** 商品评价的商家回复 Request VO */
export interface ProductCommentReplyReqVO {
  id: number // 评价编号
  replyContent: string // 商家回复内容
}

/** 查询商品评价分页 */
export const getCommentPage = async (params: ProductCommentPageReqVO) => {
  return await request.get<PageResult<ProductCommentRespVO[]>>({
    url: '/product/comment/page',
    params
  })
}

/** 查询商品评价 */
export const getComment = async (id: number) => {
  return await request.get<ProductCommentRespVO>({ url: '/product/comment/get?id=' + id })
}

/** 新增虚拟评价 */
export const createComment = async (data: ProductCommentCreateReqVO) => {
  return await request.post<boolean>({ url: '/product/comment/create', data })
}

/** 更新商品评价可见性 */
export const updateCommentVisible = async (data: ProductCommentUpdateVisibleReqVO) => {
  return await request.put<boolean>({ url: '/product/comment/update-visible', data })
}

/** 回复商品评价 */
export const replyComment = async (data: ProductCommentReplyReqVO) => {
  return await request.put<boolean>({ url: '/product/comment/reply', data })
}
