<!-- AI 子 Agent 会话的只读查看：任务与回复；不建连接，根会话页面收到子 Agent 结束、会话更新时回读，生成中时展示已落库的状态 -->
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
            <!-- 状态按字典展示；完成时不展示 -->
            <span
              v-if="item.status !== AiSessionMessageStatusEnum.SUCCESS"
              :style="{ color: getSessionMessageStatusInfo(item.status)?.color }"
            >
              · {{ getSessionMessageStatusInfo(item.status)?.label }}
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
import type { AiSessionMessageRespVO } from '@/api/ai1/session/message'
import { getSessionMessageMyList } from '@/api/ai1/session/message'
import { AiSessionMessageStatusEnum } from '@/views/ai1/utils/constants'
import {
  AI_SESSION_UPDATE_KEY,
  getSessionMessageStatusInfo,
  getSessionMessageText,
  isSessionSummaryMessage,
  isSessionUserMessage
} from '@/views/ai1/utils/session'
import SessionMessageParts from './SessionMessageParts.vue'

defineOptions({ name: 'AiSessionSubAgentDrawer' })

const visible = ref(false) // 是否展示
const loading = ref(false) // 加载中
const title = ref('') // 标题
const list = ref<AiSessionMessageRespVO[]>([]) // 子会话的消息
let sessionId: number | undefined // 子会话编号
let refreshing = false // 是否正在回读
let refreshPending = false // 回读中又收到更新：结束后再回读一次
const sessionUpdate = inject(AI_SESSION_UPDATE_KEY, undefined) // 根会话页面收到的会话更新；没有时（例如管理端）只读取一次
let viewing = false // 是否已登记为查看中：查看期间根会话页面保持跟随

/** 打开：加载子会话的消息 */
const open = (id: number, drawerTitle: string) => {
  sessionId = id
  title.value = drawerTitle
  list.value = []
  visible.value = true
  if (sessionUpdate && !viewing) {
    sessionUpdate.viewers.value++
    viewing = true
  }
  getList()
}
defineExpose({ open })

/**
 * 加载消息；silent 为回读，不展示加载中。生成中的回复只展示已落库的内容与状态，不接收逐字正文，结束后随会话更新回读完整内容。
 * 合并同一时刻的多次更新：回读中再收到的，结束后再回读一次
 */
const getList = async (silent = false) => {
  if (refreshing) {
    refreshPending = true
    return
  }
  const id = sessionId
  refreshing = true
  loading.value = !silent
  try {
    const data = await getSessionMessageMyList(id!)
    if (id === sessionId && visible.value) {
      list.value = data
    }
  } catch {
    // 回读失败：下次更新时重试；首次加载失败时为空
  } finally {
    loading.value = false
    refreshing = false
  }
  if (refreshPending && sessionId && visible.value) {
    refreshPending = false
    getList(true)
  }
}

/** 根会话页面收到子 Agent 结束（例如下一层子 Agent）、会话更新：回读 */
watch(
  () => sessionUpdate?.version.value,
  () => {
    if (visible.value && sessionId) {
      getList(true)
    }
  }
)

/** 关闭：取消查看登记，不停止生成 */
const handleClosed = () => {
  if (viewing) {
    sessionUpdate!.viewers.value--
    viewing = false
  }
  refreshPending = false
  sessionId = undefined
  list.value = []
}

/** 卸载：抽屉未关闭时（例如切换页面）同样取消登记 */
onBeforeUnmount(handleClosed)
</script>
