<!-- AI 子 Agent 会话的只读查看：任务与回复；回复生成中时按消息编号续传，关闭时断开接收，不停止生成 -->
<template>
  <el-drawer
    v-model="visible"
    :title="title"
    size="min(720px, 92vw)"
    append-to-body
    destroy-on-close
    @closed="handleClosed"
  >
    <div v-loading="loading" class="min-h-120px flex flex-col gap-16px">
      <template v-for="item in list" :key="item.id">
        <!-- 任务：上层 Agent 交给子 Agent 的 prompt -->
        <div v-if="isSessionUserMessage(item)">
          <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">任务</div>
          <div
            class="whitespace-pre-wrap break-words rounded-6px bg-[var(--el-fill-color-light)] px-10px py-8px text-13px"
            v-text="getSessionMessageText(item)"
          ></div>
        </div>
        <!-- 子 Agent 的回复 -->
        <div v-else-if="!isSessionSummaryMessage(item)">
          <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">
            回复
            <!-- TODO @AI：字典，搞下！ -->
            <span
              v-if="item.status === AiSessionMessageStatusEnum.GENERATING"
              class="text-[var(--el-color-primary)]"
            >
              · 生成中
            </span>
            <span
              v-else-if="item.status === AiSessionMessageStatusEnum.FAILED"
              class="text-[var(--el-color-danger)]"
            >
              · 失败
            </span>
            <span
              v-else-if="item.status === AiSessionMessageStatusEnum.STOPPED"
              class="text-[var(--el-color-warning)]"
            >
              · 已停止
            </span>
          </div>
          <SessionMessageParts
            :parts="item.parts"
            :generating="item.status === AiSessionMessageStatusEnum.GENERATING"
          />
        </div>
      </template>
      <el-empty v-if="!loading && list.length === 0" description="暂无内容" />
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { SessionMessageApi, type SessionMessage } from '@/api/ai1/session/message'
import { AiSessionMessageStatusEnum, AiSessionStreamEventEnum } from '@/views/ai1/utils/constants'
import {
  getSessionMessageText,
  hasRunningBackgroundSubAgent,
  isSessionSummaryMessage,
  isSessionUserMessage
} from '@/views/ai1/utils/session'
import SessionMessageParts from './SessionMessageParts.vue'

defineOptions({ name: 'AiSessionSubAgentDrawer' })

const visible = ref(false) // 是否展示
const loading = ref(false) // 加载中
const title = ref('') // 标题
const list = ref<SessionMessage[]>([]) // 子会话的消息
let sessionId: number | undefined // 子会话编号
let controller: AbortController | undefined // 续传连接：关闭抽屉时断开
// TODO @AI：为什么通过 POLL_INTERVAL_MS 获取噢？不通过 sse 么？感觉更合理？
const POLL_INTERVAL_MS = 3000 // 有运行中的后台子 Agent（下一层）时回读的间隔，单位：毫秒
let pollTimer: ReturnType<typeof setTimeout> | undefined // 回读的定时器：关闭抽屉时清除

/** 打开：加载子会话的消息，生成中的回复续传 */
const open = (id: number, drawerTitle: string) => {
  sessionId = id
  title.value = drawerTitle
  list.value = []
  visible.value = true
  getList()
}
defineExpose({ open })

/** 加载消息；回复生成中时续传，回复已结束、下一层仍有运行中的后台子 Agent 时定时回读；silent 为回读，不展示加载中 */
const getList = async (silent = false) => {
  clearPoll()
  const id = sessionId
  loading.value = !silent
  try {
    const data = await SessionMessageApi.getSessionMessageMyList(id!)
    if (id !== sessionId || !visible.value) {
      return
    }
    list.value = data
  } catch {
    // 回读失败：下次回读重试；首次加载失败时为空
  } finally {
    loading.value = false
  }
  if (id !== sessionId || !visible.value) {
    return
  }
  const generating = list.value.find(
    (item) => !isSessionUserMessage(item) && item.status === AiSessionMessageStatusEnum.GENERATING
  )
  if (generating) {
    resume(generating)
  } else if (hasRunningBackgroundSubAgent(list.value)) {
    pollTimer = setTimeout(() => getList(true), POLL_INTERVAL_MS)
  }
}

/** 清除回读的定时器 */
const clearPoll = () => {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = undefined
  }
}

/** 续传生成中的回复：只处理正文、片段增量；结束后重新加载，以数据库为准 */
const resume = (assistantMessage: SessionMessage) => {
  controller?.abort()
  const current = new AbortController()
  controller = current
  assistantMessage.parts = []
  let finished = false
  SessionMessageApi.resumeSessionMessageStream(assistantMessage.id, undefined, current, {
    onEvent: ({ event, data }) => {
      if (controller !== current) {
        return
      }
      if (event === AiSessionStreamEventEnum.DELTA && data?.partId) {
        const part = assistantMessage.parts.find((item) => item.id === data.partId)
        if (part) {
          part.text = (part.text || '') + (data.text || '')
        } else {
          assistantMessage.parts.push({
            id: data.partId,
            type: data.partType,
            text: data.text || ''
          })
        }
      } else if (event === AiSessionStreamEventEnum.PART && data?.id) {
        const index = assistantMessage.parts.findIndex((item) => item.id === data.id)
        if (index >= 0) {
          assistantMessage.parts[index] = data
        } else {
          assistantMessage.parts.push(data)
        }
      } else if (
        event === AiSessionStreamEventEnum.DONE ||
        event === AiSessionStreamEventEnum.ERROR
      ) {
        finished = true
      }
    },
    onError: (error) => {
      throw error
    },
    onClose: () => {}
  })
    .catch(() => {})
    .finally(() => {
      // 仍在查看：结束或断线后重新加载，以数据库为准；断线且仍在生成时，下次打开再续传
      if (controller === current && visible.value) {
        controller = undefined
        if (finished) {
          getList(true)
        }
      }
    })
}

/** 关闭：断开接收，不停止生成 */
const handleClosed = () => {
  clearPoll()
  controller?.abort()
  controller = undefined
  sessionId = undefined
  list.value = []
}

/** 卸载：抽屉未关闭时（例如切换页面）同样清理轮询与订阅 */
onBeforeUnmount(handleClosed)
</script>
