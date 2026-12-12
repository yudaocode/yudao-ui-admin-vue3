import { ReplyType } from '@/utils/constants'

interface _Reply {
  accountId: number
  type: ReplyType
  name?: string | null
  content?: string | null
  mediaId?: string | null
  url?: string | null
  title?: string | null
  description?: string | null
  thumbMediaId?: string | null
  thumbMediaUrl?: string | null
  musicUrl?: string | null
  hqMusicUrl?: string | null
  introduction?: string | null
  articles?: any[]
}

type Reply = _Reply //Partial<_Reply>

/** 利用旧的reply[accountId, type]初始化新的Reply */
const createEmptyReply = (old: Reply | Ref<Reply>): Reply => {
  return {
    accountId: unref(old).accountId,
    type: unref(old).type,
    name: null,
    content: null,
    mediaId: null,
    url: null,
    title: null,
    description: null,
    thumbMediaId: null,
    thumbMediaUrl: null,
    musicUrl: null,
    hqMusicUrl: null,
    introduction: null,
    articles: []
  }
}

export type { Reply }
export { createEmptyReply }
