import type { ImChannelRespVO } from '@/api/im/manager/channel'
import type { DbClient } from '../../utils/db'
import type { ChannelDO } from '../types'

import { defineStore, acceptHMRUpdate } from 'pinia'

import { getSimpleChannelList } from '@/api/im/manager/channel'
import { CommonStatusEnum, ImConversationType } from '@/utils/constants'

import { useConversationStore } from './conversation-store'
import { getDb, initDb } from '../../utils/db'
import {
  ResourceRequestMode,
  runResourceRequest,
  ResourceRequestKey
} from '../../utils/resource-request'

/**
 * IM 频道 Store
 *
 * 负责：缓存当前用户能看到的频道精简列表（含 id / code / name / avatar），
 * 供会话列表 / 卡片渲染时反查频道名称 + 头像，避免显示「频道 1」这种占位
 */
export const useChannelStore = defineStore('imChannelStore', {
  state: () => ({
    channels: [] as ImChannelRespVO[],
    loaded: false
  }),

  getters: {
    getChannel(state): (id: number) => ImChannelRespVO | undefined {
      return (id: number) => state.channels.find((c) => c.id === id)
    }
  },

  actions: {
    /** 从 IndexedDB 恢复频道列表 */
    async loadChannelList(): Promise<boolean> {
      try {
        const cached = await getDb().getAll<ChannelDO>('channels')
        if (!cached || cached.length === 0) {
          return false
        }
        this.channels = cached
        return true
      } catch (e) {
        console.warn('[IM channelStore] 本地频道缓存读取失败', e)
        return false
      }
    },

    /** 保存频道列表 */
    async saveChannelList(channels: ImChannelRespVO[], db: DbClient = getDb()): Promise<void> {
      await db.transaction(['channels'], 'readwrite', async (tx) => {
        await db.clearStore('channels', tx)
        for (const channel of channels) {
          await db.put('channels', channel, tx)
        }
      })
    },

    /** 拉取启用的频道精简列表；成功后回填会话列表已有的频道 name / avatar，覆盖 IDB 旧占位 */
    async fetchChannelList(force = false) {
      if (this.loaded && !force) {
        return this.channels
      }
      return runResourceRequest(
        ResourceRequestKey.CHANNEL_LIST,
        async () => {
          const db = await initDb()
          const channels = (await getSimpleChannelList(CommonStatusEnum.ENABLE)) || []
          this.channels = channels
          this.loaded = true
          this.syncChannelConversationMetadata(db)
          await this.saveChannelList(channels, db).catch((e) =>
            console.warn('[IM channelStore] 本地频道缓存写入失败', e)
          )
          return channels
        },
        { mode: ResourceRequestMode.SINGLE_FLIGHT, refreshAfterPending: force }
      )
    },

    /** 用最新的频道信息覆盖已有 CHANNEL 会话的 name / avatar */
    syncChannelConversationMetadata(db: DbClient = getDb()) {
      const conversationStore = useConversationStore()
      const indexed = new Map(this.channels.map((c) => [c.id, c]))
      conversationStore.conversations.forEach((conversation) => {
        if (conversation.type !== ImConversationType.CHANNEL) {
          return
        }
        const channel = indexed.get(conversation.targetId)
        if (!channel) {
          return
        }
        conversationStore.updateConversation(
          ImConversationType.CHANNEL,
          conversation.targetId,
          {
            name: channel.name,
            avatar: channel.avatar
          },
          db
        )
      })
    },

    /** 清空频道内存 */
    clear() {
      this.channels = []
      this.loaded = false
    }
  }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useChannelStore, import.meta.hot))
}
