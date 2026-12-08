import request from '@/config/axios'

/** 管理后台 - 公众号已发布列表的分页 Request VO */
export interface MpFreePublishPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
}

/** 公众号已发布图文的条目，对应 WxJava WxMpFreePublishArticles */
export interface MpFreePublishArticle {
  title?: string // 标题
  author?: string // 作者
  digest?: string // 摘要
  content?: string // 内容
  contentSourceUrl?: string // 原文链接
  thumbMediaId?: string // 封面图的素材编号
  showCoverPic?: number // 是否显示封面
  needOpenComment?: number // 是否打开评论
  onlyFansCanComment?: number // 是否只有粉丝可以评论
  thumbUrl?: string // 封面图地址，列表时后端按 thumbMediaId 回填
  url?: string // 文章链接
  isDeleted?: boolean // 是否已删除
}

/** 公众号已发布图文的内容，对应 WxJava WxMpFreePublishInfo */
export interface MpFreePublishContent {
  newsItem: MpFreePublishArticle[] // 图文条目
}

/** 公众号已发布图文列表的一项，对应 WxJava WxMpFreePublishItem */
export interface MpFreePublishItem {
  articleId: string // 发布记录的编号
  content: MpFreePublishContent // 图文内容
  updateTime: string // 更新时间
}

/** 获得公众号已发布图文分页 */
export const getFreePublishPage = (query: MpFreePublishPageReqVO) => {
  return request.get<PageResult<MpFreePublishItem[]>>({
    url: '/mp/free-publish/page',
    params: query
  })
}

/** 删除公众号已发布图文 */
export const deleteFreePublish = (accountId: number, articleId: string) => {
  return request.delete<boolean>({
    url: '/mp/free-publish/delete?accountId=' + accountId + '&articleId=' + articleId
  })
}

/** 发布公众号草稿 */
export const submitFreePublish = (accountId: number, mediaId: string) => {
  return request.post<string>({
    url: '/mp/free-publish/submit?accountId=' + accountId + '&mediaId=' + mediaId
  })
}
