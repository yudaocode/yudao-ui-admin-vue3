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
    content: '',
    contentSourceUrl: '',
    thumbUrl: ''
  }
}

export type { NewsItem }
export { createEmptyNewsItem }
