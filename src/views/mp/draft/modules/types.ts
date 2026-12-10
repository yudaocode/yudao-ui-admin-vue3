import type { MpDraftArticle } from '@/api/mp/draft'

/** 草稿图文条目。picUrl 是前端为 wx-news 预览封面补的字段，后端没有 */
type NewsItem = MpDraftArticle & { picUrl?: string }

/** 创建空的图文项 */
function createEmptyNewsItem(): NewsItem {
  return {
    title: '',
    thumbMediaId: '',
    author: '',
    digest: '',
    // 三个开关沿用原有的空串初值，保持新建草稿的提交内容不变
    showCoverPic: '' as unknown as number,
    content: '',
    contentSourceUrl: '',
    needOpenComment: '' as unknown as number,
    onlyFansCanComment: '' as unknown as number,
    thumbUrl: ''
  }
}

export type { NewsItem }
export { createEmptyNewsItem }
