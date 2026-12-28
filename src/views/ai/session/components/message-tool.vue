<!-- AI 会话消息的工具调用：执行时展开，结束后自动收起一次，之后由用户点击切换；Agent 关闭「展示工具调用」时只展示标题行。
     调用前需要用户确认的工具，等待确认时展示确认卡（工具名、入参、允许 / 拒绝），入参始终展示；本轮回复随即结束，确认后另起续接 -->
<script setup lang="ts">
import type { SessionMessageToolCall } from '@/api/ai/session/message'

import { AiToolCallStatusEnum, AiToolConfirmStatusEnum } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'
import { AI_SHOW_TOOL_PROCESS_KEY } from '@/views/ai/utils'

defineOptions({ name: 'AiSessionMessageTool' })

const props = defineProps<{
  toolCall: SessionMessageToolCall // 工具调用
  confirmable?: boolean // 待确认时是否可以在这里允许、拒绝；否则只提示等待
  confirmExpired?: boolean // 确认是否已失效：所在回复已停止、失败，或之后已有新消息
  confirming?: boolean // 确认是否正在提交
}>()

const emit = defineEmits<{
  confirm: [approved: boolean] // 允许、拒绝
}>()

const pending = computed(
  () =>
    props.toolCall.status === AiToolCallStatusEnum.RUNNING &&
    props.toolCall.confirmStatus === AiToolConfirmStatusEnum.WAITING
) // 是否待确认：还没有决定，且没有失效
const waiting = computed(() => pending.value && !props.confirmExpired) // 是否在等待用户确认

const showProcess = inject(AI_SHOW_TOOL_PROCESS_KEY, ref(true)) // 是否展示入参与结果，由会话页按 Agent 的设置注入
const expanded = ref(
  showProcess.value && props.toolCall.status === AiToolCallStatusEnum.RUNNING && !pending.value
) // 是否展开入参与结果；历史消息、已失效的确认默认收起

/** 执行结束时，自动收起一次 */
watch(
  () => props.toolCall.status,
  (_, oldStatus) => {
    if (oldStatus === AiToolCallStatusEnum.RUNNING) {
      expanded.value = false
    }
  }
)

const statusInfo = computed(() => {
  if (pending.value) {
    return {
      label: '已失效',
      class: 'text-[var(--el-color-info)]'
    }
  }
  // 发起确认的分块只记录决定：允许后的执行过程在续接的回复里
  if (
    props.toolCall.ask?.confirm &&
    props.toolCall.confirmStatus === AiToolConfirmStatusEnum.APPROVED
  ) {
    return {
      label: '已允许',
      class: 'text-[var(--el-color-success)]'
    }
  }
  switch (props.toolCall.confirmStatus) {
    case AiToolConfirmStatusEnum.REJECTED:
      return {
        label: '已拒绝',
        class: 'text-[var(--el-color-warning)]'
      }
    case AiToolConfirmStatusEnum.EXPIRED:
      return {
        label: '已失效',
        class: 'text-[var(--el-color-info)]'
      }
    case AiToolConfirmStatusEnum.CANCELED:
      return {
        label: '未执行',
        class: 'text-[var(--el-color-info)]'
      }
  }
  switch (props.toolCall.status) {
    case AiToolCallStatusEnum.SUCCESS:
      return undefined
    case AiToolCallStatusEnum.RUNNING:
      return {
        label: '执行中',
        class: 'text-[var(--el-color-primary)]'
      }
    case AiToolCallStatusEnum.FAILED:
      return {
        label: '失败',
        class: 'text-[var(--el-color-danger)]'
      }
    default:
      return {
        label: '结果未知',
        class: 'text-[var(--el-color-warning)]'
      }
  }
}) // 状态展示：成功时不展示；没有执行的（用户拒绝、没有确认就发了新消息、等待确认时停止）给出原因

const inputText = computed(() => JSON.stringify(props.toolCall.input ?? {}, null, 2))

const costText = computed(() => {
  const { startTime, endTime } = props.toolCall
  if (!startTime || !endTime) {
    return ''
  }
  return formatMsDuration(endTime - startTime)
})
</script>

<template>
  <!-- 待确认 -->
  <div v-if="waiting" class="session-tool-confirm my-6px rounded-8px px-14px py-12px">
    <div class="flex items-center gap-8px">
      <Icon
        icon="ep:warning-filled"
        :size="16"
        class="flex-shrink-0 text-[var(--el-color-warning)]"
      />
      <span class="text-14px font-600 text-[var(--el-text-color-primary)]">工具调用待确认</span>
      <span class="ml-auto min-w-0 truncate text-12px text-[var(--el-text-color-secondary)]">
        {{ toolCall.title ? `${toolCall.title} · ${toolCall.name}` : toolCall.name }}
      </span>
    </div>
    <div class="mb-6px mt-8px text-13px text-[var(--el-text-color-regular)]">
      Agent 请求调用以下工具，允许后执行并继续回复：
    </div>
    <pre class="tool-pre">{{ inputText }}</pre>
    <div class="mt-10px flex items-center gap-8px">
      <span class="mr-auto text-12px text-[var(--el-text-color-secondary)]">
        {{ confirmable ? '等待你的确认…' : '等待确认…' }}
      </span>
      <template v-if="confirmable">
        <ElButton size="small" :disabled="confirming" @click="emit('confirm', false)">
          拒绝
        </ElButton>
        <ElButton size="small" type="primary" :loading="confirming" @click="emit('confirm', true)">
          允许
        </ElButton>
      </template>
    </div>
  </div>
  <div v-else>
    <ElButton
      text
      type="info"
      size="small"
      class="session-process-toggle"
      :aria-expanded="showProcess ? expanded : undefined"
      @click="expanded = showProcess && !expanded"
    >
      <Icon
        v-if="showProcess"
        icon="ep:arrow-right"
        :size="11"
        class="mr-4px flex-shrink-0 transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      <Icon v-else icon="ep:tools" :size="11" class="mr-4px flex-shrink-0" />
      <span class="truncate">{{ toolCall.title || toolCall.name }}</span>
      <!-- 成功时只给耗时，其它状态给出文案 -->
      <span v-if="statusInfo" class="ml-6px flex-shrink-0" :class="statusInfo.class">
        {{ statusInfo.label }}
      </span>
      <span v-else-if="costText" class="ml-6px flex-shrink-0">{{ costText }}</span>
    </ElButton>
    <!-- 入参与结果 -->
    <div v-if="showProcess" v-show="expanded" class="session-process-detail">
      <div class="mb-4px">
        工具 {{ toolCall.name }}<template v-if="costText"> · 耗时 {{ costText }}</template
        ><template v-if="toolCall.confirmStatus === AiToolConfirmStatusEnum.APPROVED">
          · 已由用户允许</template
        >
      </div>
      <div class="mb-4px">入参</div>
      <pre class="tool-pre">{{ inputText }}</pre>
      <template v-if="toolCall.output">
        <div class="mb-4px mt-8px">结果</div>
        <pre class="tool-pre">{{ toolCall.output }}</pre>
      </template>
      <template v-if="toolCall.error">
        <div class="mb-4px mt-8px text-[var(--el-color-danger)]">错误</div>
        <pre class="tool-pre text-[var(--el-color-danger)]">{{ toolCall.error }}</pre>
      </template>
    </div>
  </div>
</template>

<style scoped>
.session-tool-confirm {
  background: var(--el-color-warning-light-9);
  border: 1px solid var(--el-color-warning-light-5);
}

.tool-pre {
  max-height: 240px;
  padding: 6px 8px;
  margin: 0;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  background: var(--el-fill-color-light);
  border-radius: 4px;
}
</style>
