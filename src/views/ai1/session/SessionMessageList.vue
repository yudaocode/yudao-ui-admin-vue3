<!-- AI 会话消息列表 -->
<template>
  <div class="relative h-full">
    <div
      ref="scrollRef"
      class="session-scroll box-border h-full overflow-x-hidden overflow-y-auto px-20px pb-12px pt-24px"
      @scroll="handleScroll"
    >
      <!-- 阅读列：与输入框同宽、同轴 -->
      <div class="mx-auto max-w-760px">
        <div
          v-for="item in list"
          :key="item.id"
          class="session-message mb-4px flex flex-col"
          :class="{ 'items-end': isSessionUserMessage(item) }"
        >
          <!-- 上下文摘要：折叠卡，按真实的消息顺序排在触发它的那一轮回复之后 -->
          <SessionMessageSummary
            v-if="isSessionSummaryMessage(item)"
            class="my-8px"
            :text="getSessionMessageText(item)"
          />
          <!-- 用户消息：右侧气泡，附件在气泡下方 -->
          <template v-else-if="item.role === AiSessionMessageRoleEnum.USER">
            <div
              class="max-w-85% whitespace-pre-wrap break-words rounded-12px bg-[var(--el-color-primary-light-9)] px-14px py-8px text-14px leading-[1.7] text-[var(--el-text-color-primary)]"
              v-text="getSessionMessageText(item)"
            ></div>
            <SessionMessageFiles :attachments="item.attachments" />
          </template>
          <!-- 助手消息：占满阅读列，依次是过程与正文、引用、状态提示 -->
          <template v-else>
            <!-- 片段：思考、工具、正文 -->
            <SessionMessageParts
              :parts="item.parts"
              :generating="item.status === AiSessionMessageStatusEnum.GENERATING"
              :answerable="canAnswer(item)"
              :ask-expired="isAskExpired(item)"
              :submitting="answeringMessageId === item.id"
              :tool-confirmable="toolConfirmable"
              :confirming-part-id="
                confirmingTool?.messageId === item.id ? confirmingTool.partId : undefined
              "
              @answer="(ask, answers) => emit('answer', item, ask, answers)"
              @confirm-tool="(part, approved) => emit('confirm-tool', item, part, approved)"
            />
            <!-- 等待首个片段 -->
            <div
              v-if="
                !hasVisiblePart(item) &&
                item.status === AiSessionMessageStatusEnum.GENERATING &&
                !item.interrupted
              "
              class="flex items-center text-13px leading-[1.7] text-[var(--el-text-color-secondary)]"
            >
              {{ item.compacting ? '正在整理上下文' : '思考中' }}
              <span class="ml-4px inline-flex items-end gap-2px">
                <span
                  v-for="dot in 3"
                  :key="dot"
                  class="ai-session-dot"
                  :style="{ animationDelay: `${(dot - 1) * 0.2}s` }"
                ></span>
              </span>
            </div>
            <!-- 来源入口：网页、知识引用各一个，点击后在右侧来源栏查看；本轮回复结束并确认终态后才出现 -->
            <div
              v-if="
                isSourceReady(item) &&
                (getWebPageCount(item) > 0 || getSessionKnowledgeLabel(item.chunks))
              "
              class="mt-10px flex flex-wrap items-center gap-6px"
            >
              <el-button
                v-if="getWebPageCount(item) > 0"
                size="small"
                round
                class="!ml-0"
                :type="isActiveSource(item, AiSessionSourceTypeEnum.WEB) ? 'primary' : 'default'"
                :plain="isActiveSource(item, AiSessionSourceTypeEnum.WEB)"
                :aria-pressed="isActiveSource(item, AiSessionSourceTypeEnum.WEB)"
                @click="emit('toggle-source', item, AiSessionSourceTypeEnum.WEB)"
              >
                <Icon icon="ep:link" :size="13" class="mr-4px" />
                {{ getWebPageCount(item) }} 个网页
              </el-button>
              <el-button
                v-if="getSessionKnowledgeLabel(item.chunks)"
                size="small"
                round
                class="!ml-0"
                :type="
                  isActiveSource(item, AiSessionSourceTypeEnum.KNOWLEDGE) ? 'primary' : 'default'
                "
                :plain="isActiveSource(item, AiSessionSourceTypeEnum.KNOWLEDGE)"
                :aria-pressed="isActiveSource(item, AiSessionSourceTypeEnum.KNOWLEDGE)"
                @click="emit('toggle-source', item, AiSessionSourceTypeEnum.KNOWLEDGE)"
              >
                <Icon icon="ep:collection" :size="13" class="mr-4px" />
                {{ getSessionKnowledgeLabel(item.chunks) }}
              </el-button>
            </div>
            <!-- 生成失败 -->
            <div
              v-if="item.status === AiSessionMessageStatusEnum.FAILED"
              class="session-message__notice is-danger"
            >
              <Icon icon="ep:warning" :size="13" class="mr-4px flex-shrink-0" />
              {{ item.errorMessage || '生成失败，请稍后重试' }}
            </div>
            <!-- 已停止 -->
            <div
              v-else-if="item.status === AiSessionMessageStatusEnum.STOPPED"
              class="session-message__notice"
            >
              <Icon icon="ep:info-filled" :size="13" class="mr-4px flex-shrink-0" />
              本条回复已被终止
            </div>
            <!-- 已中断 -->
            <div
              v-else-if="item.interrupted && item.status === AiSessionMessageStatusEnum.GENERATING"
              class="session-message__notice"
            >
              <Icon icon="ep:info-filled" :size="13" class="mr-4px flex-shrink-0" />
              已停止接收，服务端可能仍在生成，重新打开该会话可继续查看
            </div>
          </template>
          <!-- 次要信息：操作、时间、模型与用量；最新一条常驻，其余悬停或聚焦时出现 -->
          <div
            v-if="!isSessionSummaryMessage(item)"
            class="session-message__meta"
            :class="{
              'is-pinned':
                lastMessage?.id === item.id &&
                item.status !== AiSessionMessageStatusEnum.GENERATING,
              'flex-row-reverse': item.role === AiSessionMessageRoleEnum.USER
            }"
          >
            <div class="flex items-center">
              <el-button
                v-if="getSessionMessageText(item)"
                text
                circle
                size="small"
                title="复制正文"
                aria-label="复制正文"
                @click="handleCopy(item)"
              >
                <Icon icon="ep:document-copy" :size="14" />
              </el-button>
              <!-- 重新生成：仅最新一条已结束的助手回复；追加新一轮 -->
              <el-button
                v-if="canRegenerate(item)"
                text
                circle
                size="small"
                class="!ml-0"
                title="重新生成"
                aria-label="重新生成"
                @click="emit('regenerate', item)"
              >
                <Icon icon="ep:refresh" :size="14" />
              </el-button>
              <!-- 编辑后重发：仅最新一条用户消息；内容回填输入框，发送后追加新一轮 -->
              <el-button
                v-if="canEdit(item)"
                text
                circle
                size="small"
                class="!ml-0"
                title="编辑后重发"
                aria-label="编辑后重发"
                @click="emit('edit-resend', item)"
              >
                <Icon icon="ep:edit" :size="14" />
              </el-button>
            </div>
            <span>{{ formatDate(item.createTime) }}</span>
            <template v-if="item.role === AiSessionMessageRoleEnum.ASSISTANT">
              <span v-if="item.model">{{ item.model }}</span>
              <span v-if="item.totalTokens">
                输入 {{ formatTokenCount(item.inputTokens) }} · 输出
                {{ formatTokenCount(item.outputTokens) }} · 合计
                {{ formatTokenCount(item.totalTokens) }} Token
              </span>
            </template>
          </div>
        </div>
      </div>
    </div>
    <!-- 回到底部 -->
    <button
      v-if="!nearBottom"
      type="button"
      aria-label="回到底部"
      class="absolute bottom-12px left-1/2 z-10 -translate-x-1/2 h-36px w-36px flex cursor-pointer items-center justify-center border border-[var(--el-border-color)] border-solid rounded-full bg-[var(--el-bg-color)] text-16px text-[var(--el-text-color-regular)] shadow-[0_2px_8px_rgb(0_0_0/12%)] hover:border-[var(--el-color-primary)] hover:text-[var(--el-color-primary)]"
      title="回到底部"
      @click="scrollToBottom(true)"
    >
      <Icon icon="ep:arrow-down" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { formatDate } from '@/utils/formatTime'
import {
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum
} from '@/views/ai1/utils/constants'
import { formatTokenCount, getSessionKnowledgeLabel } from '@/views/ai1/utils/format'
import {
  getSessionMessageText,
  getSessionWebPages,
  isSessionSummaryMessage,
  isSessionUserMessage
} from '@/views/ai1/utils/session'
import type { AiSessionMessageItem } from '@/views/ai1/utils/session'
import type {
  SessionMessageAsk,
  SessionMessageAskAnswer,
  SessionMessagePart
} from '@/api/ai1/session/message'
import SessionMessageParts from './components/SessionMessageParts.vue'
import SessionMessageFiles from './components/SessionMessageFiles.vue'
import SessionMessageSummary from './components/SessionMessageSummary.vue'
import { AiSessionSourceTypeEnum } from '@/views/ai1/utils/constants'

defineOptions({ name: 'AiSessionMessageList' })

const props = defineProps<{
  list: AiSessionMessageItem[] // 消息列表
  streaming?: boolean // 是否正在接收，接收中不显示重新生成、编辑
  sourceMessage?: AiSessionMessageItem // 来源栏正在查看的消息
  sourceType?: string // 来源栏正在查看的来源类型，参见 AiSessionSourceTypeEnum
  answeringMessageId?: number // 当前会话正在提交回答的助手消息编号：提交期间不可重新生成、编辑
  toolConfirmable?: boolean // 待确认的工具调用是否可以在这里允许、拒绝：只有【我的】会话可以
  confirmingTool?: { messageId: number; partId: string } // 正在提交确认的工具调用
}>()

const emit = defineEmits<{
  regenerate: [message: AiSessionMessageItem] // 重新生成
  'edit-resend': [message: AiSessionMessageItem] // 编辑后重发
  'toggle-source': [message: AiSessionMessageItem, type: string] // 打开、收起来源栏
  answer: [
    message: AiSessionMessageItem,
    ask: SessionMessageAsk,
    answers: SessionMessageAskAnswer[]
  ] // 回答提问
  'confirm-tool': [message: AiSessionMessageItem, part: SessionMessagePart, approved: boolean] // 允许、拒绝待确认的工具调用
}>()

const message = useMessage() // 消息弹窗
const { copy } = useClipboard() // 复制

/** 最新一条普通消息：上下文摘要排在本轮回复之后，不算最新一条 */
const lastMessage = computed(() =>
  [...props.list].reverse().find((item) => !isSessionSummaryMessage(item))
)

/** 复制正文：不含思考、工具 */
const handleCopy = async (item: AiSessionMessageItem) => {
  await copy(getSessionMessageText(item))
  message.success('已复制')
}

/** 去重后的网页数量 */
const getWebPageCount = (item: AiSessionMessageItem) =>
  getSessionWebPages(item.webSearchPages).length

/**
 * 该条回复的来源是否可以展示：本轮已结束，且终态已确认
 *
 * 生成中（含断线后服务端仍在生成）不展示；正在接收的那一条（最新一条）即使已收到引用、终态，也要等接收和回读结束。
 * 之前已结束的回复不受后续轮次影响
 */
const isSourceReady = (item: AiSessionMessageItem) => {
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false
  }
  return !(props.streaming && lastMessage.value?.id === item.id)
}

/** 来源栏是否正在查看该消息的这类来源 */
const isActiveSource = (item: AiSessionMessageItem, type: string) =>
  props.sourceMessage?.id === item.id && props.sourceType === type

/** 最新一条已结束（非生成中）的助手消息可重新生成；正在提交回答时不可 */
const canRegenerate = (item: AiSessionMessageItem) => {
  if (
    props.streaming ||
    props.answeringMessageId ||
    item.role !== AiSessionMessageRoleEnum.ASSISTANT ||
    item.id < 0
  ) {
    return false
  }
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false
  }
  return lastMessage.value?.id === item.id
}

/** 提问可以回答：最新一条、已成功结束的助手回复，且不在接收中；已停止、失败的回复不能回答 */
const canAnswer = (item: AiSessionMessageItem) =>
  !props.streaming &&
  item.id > 0 &&
  item.status === AiSessionMessageStatusEnum.SUCCESS &&
  lastMessage.value?.id === item.id

/** 提问已失效：所在回复已停止、失败，或之后已有新消息；生成中的不算 */
const isAskExpired = (item: AiSessionMessageItem) =>
  item.status !== AiSessionMessageStatusEnum.GENERATING &&
  (item.status !== AiSessionMessageStatusEnum.SUCCESS || lastMessage.value?.id !== item.id)

/** 最新一条用户消息可编辑后重发；正在提交回答时不可 */
const canEdit = (item: AiSessionMessageItem) => {
  if (props.streaming || props.answeringMessageId || !isSessionUserMessage(item)) {
    return false
  }
  const lastUser = [...props.list].reverse().find((message) => isSessionUserMessage(message))
  return lastUser?.id === item.id
}

const scrollRef = ref<HTMLElement>() // 滚动容器
const nearBottom = ref(true) // 是否贴近底部

/** 助手消息是否已有可见内容 */
const hasVisiblePart = (item: AiSessionMessageItem) =>
  item.parts?.some((part) => part.type === AiSessionMessagePartTypeEnum.TOOL || !!part.text)

/** 滚动时，计算是否贴近底部 */
const handleScroll = () => {
  const el = scrollRef.value
  if (!el) {
    return
  }
  nearBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 80
}

/** 平滑滚动到底部：每帧按最新高度计算，滚动期间内容增长（如续传重放）也能到底 */
const smoothScrollToBottom = (el: HTMLElement) => {
  const startTop = el.scrollTop
  if (el.scrollHeight - el.clientHeight - startTop <= 0) {
    return
  }
  const duration = 260
  const startTime = performance.now()
  const easeOutCubic = (progress: number) => 1 - Math.pow(1 - progress, 3)
  const tick = (now: number) => {
    const progress = Math.min((now - startTime) / duration, 1)
    const distance = el.scrollHeight - el.clientHeight - startTop
    el.scrollTop = startTop + distance * easeOutCubic(progress)
    if (progress < 1) {
      requestAnimationFrame(tick)
    }
  }
  requestAnimationFrame(tick)
}

/** 滚动到底部：force 为 true 时强制吸底，否则仅在贴近底部时吸底 */
const scrollToBottom = async (force = false) => {
  await nextTick()
  const el = scrollRef.value
  if (!el || (!force && !nearBottom.value)) {
    return
  }
  if (force) {
    smoothScrollToBottom(el)
  } else {
    el.scrollTop = el.scrollHeight
  }
  nearBottom.value = true
}

defineExpose({ scrollToBottom })
</script>

<style scoped>
/* 滚动条两侧对称留位，阅读列与输入框保持同轴 */
.session-scroll {
  scrollbar-gutter: stable both-edges;
}

/* 状态提示：失败、已停止、已中断 */
.session-message__notice {
  display: flex;
  width: fit-content;
  max-width: 100%;
  padding: 4px 10px;
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border-radius: 6px;
  align-items: center;
}

.session-message__notice.is-danger {
  color: var(--el-color-danger);
  background: var(--el-color-danger-light-9);
}

/* 次要信息：占位不跳动；最新一条常驻，其余悬停或键盘聚焦时出现，触屏设备常驻 */
.session-message__meta {
  display: flex;
  min-height: 24px;
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--el-text-color-placeholder);
  opacity: 0;
  transition: opacity 0.15s;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 10px;
}

.session-message__meta.is-pinned,
.session-message:hover .session-message__meta,
.session-message:focus-within .session-message__meta {
  opacity: 1;
}

@media (hover: none) {
  .session-message__meta {
    opacity: 1;
  }
}

/* 思考中：省略号逐点跳动 */
.ai-session-dot {
  width: 3px;
  height: 3px;
  background: currentcolor;
  border-radius: 50%;
  animation: ai-session-dot 1.2s infinite ease-in-out;
}

@keyframes ai-session-dot {
  0%,
  60%,
  100% {
    opacity: 0.25;
    transform: translateY(0);
  }

  30% {
    opacity: 1;
    transform: translateY(-4px);
  }
}
</style>
