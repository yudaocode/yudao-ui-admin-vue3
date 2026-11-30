<!-- AI 会话消息的子 Agent：call_agent 的调用卡片，或后台子 Agent 的结束通知；可下钻查看只读子会话，后台运行中可停止 -->
<template>
  <div class="sub-agent-card">
    <div class="flex items-center gap-6px">
      <Icon icon="ep:connection" :size="13" class="flex-shrink-0 text-[var(--el-color-primary)]" />
      <span class="flex-shrink-0 font-500 text-[var(--el-text-color-regular)]">
        {{ notice ? '后台结果' : '子 Agent' }} · {{ agentName }}
      </span>
      <!-- TODO @AI：不要这种换行； -->
      <span v-if="description" class="min-w-0 truncate" :title="description">{{
        description
      }}</span>
      <el-tag v-if="background" size="small" type="info" class="flex-shrink-0">后台</el-tag>
      <!-- TODO @AI：不要这种换行； -->
      <span v-if="statusInfo" class="flex-shrink-0" :class="statusInfo.class">{{
        statusInfo.label
      }}</span>
      <span class="flex-1"></span>
      <el-button
        v-if="stoppable"
        link
        type="danger"
        size="small"
        :loading="stopping"
        @click="handleStop"
      >
        停止
      </el-button>
      <el-button v-if="sessionId" link type="primary" size="small" @click="handleView">
        查看
      </el-button>
    </div>
    <div v-if="toolCall?.error" class="mt-4px break-words text-[var(--el-color-danger)]">
      {{ toolCall.error }}
    </div>
    <SessionSubAgentDrawer ref="drawerRef" />
  </div>
</template>

<script setup lang="ts">
import { SilentRequestError } from '@/config/axios/service'
import {
  SessionMessageApi,
  type SessionMessageNotice,
  type SessionMessageToolCall
} from '@/api/ai1/session/message'
import { AiSessionMessageStatusEnum, AiToolCallStatusEnum } from '@/views/ai1/utils/constants'
import SessionSubAgentDrawer from './SessionSubAgentDrawer.vue'

defineOptions({ name: 'AiSessionMessageSubAgent' })

const props = defineProps<{
  toolCall?: SessionMessageToolCall // call_agent 的调用
  notice?: SessionMessageNotice // 后台子 Agent 的结束通知
}>()

const message = useMessage() // 消息弹窗

const subAgent = computed(() => props.toolCall?.subAgent)
const sessionId = computed(() => props.notice?.sessionId ?? subAgent.value?.sessionId)
const agentName = computed(
  () =>
    props.notice?.agentName ??
    subAgent.value?.agentName ??
    props.toolCall?.input?.subagent_type ??
    '-'
)
const description = computed(
  () => props.notice?.description ?? (props.toolCall?.input?.description as string | undefined)
)
const background = computed(() => !props.notice && !!subAgent.value?.background)

/** 子会话的状态：通知、已补齐的状态优先；流式接收期间按工具状态推断 */
const status = computed<number | undefined>(() => {
  if (props.notice) {
    return props.notice.status
  }
  if (subAgent.value?.status != null) {
    return subAgent.value.status
  }
  switch (props.toolCall?.status) {
    case AiToolCallStatusEnum.RUNNING:
      return AiSessionMessageStatusEnum.GENERATING
    case AiToolCallStatusEnum.SUCCESS:
      // 后台执行时，工具成功只代表已启动
      return background.value
        ? AiSessionMessageStatusEnum.GENERATING
        : AiSessionMessageStatusEnum.SUCCESS
    case AiToolCallStatusEnum.FAILED:
      return AiSessionMessageStatusEnum.FAILED
    default:
      return undefined
  }
})

// TODO @AI：字典配置下把。简化下；其他类似的，也可以搞下；
const statusInfo = computed(() => {
  switch (status.value) {
    case AiSessionMessageStatusEnum.GENERATING:
      return { label: '运行中', class: 'text-[var(--el-color-primary)]' }
    case AiSessionMessageStatusEnum.SUCCESS:
      return { label: '完成', class: 'text-[var(--el-color-success)]' }
    case AiSessionMessageStatusEnum.FAILED:
      return { label: '失败', class: 'text-[var(--el-color-danger)]' }
    case AiSessionMessageStatusEnum.STOPPED:
      return { label: '已停止', class: 'text-[var(--el-color-warning)]' }
    default:
      return { label: '结果未知', class: 'text-[var(--el-color-warning)]' }
  }
})

/** 只有后台子 Agent 可以单独停止；同步子 Agent 随上层回复停止 */
const stoppable = computed(
  () =>
    background.value &&
    !!subAgent.value?.messageId &&
    status.value === AiSessionMessageStatusEnum.GENERATING
)

/** 停止后台子 Agent：只停止这一条，结果以通知回到上层 */
const stopping = ref(false)
const handleStop = async () => {
  stopping.value = true
  try {
    await SessionMessageApi.stopSessionMessageMy(subAgent.value!.messageId)
    message.success('已请求停止')
  } catch (error) {
    // 停止请求以 silent 发出，失败只在这里提示一次
    message.error(
      error instanceof SilentRequestError && error.message ? error.message : '停止失败，请稍后重试'
    )
  } finally {
    stopping.value = false
  }
}

/** 查看只读子会话 */
const drawerRef = ref<InstanceType<typeof SessionSubAgentDrawer>>()
const handleView = () => {
  drawerRef.value?.open(
    sessionId.value!,
    `${agentName.value}${description.value ? ' · ' + description.value : ''}`
  )
}
</script>

<style scoped>
.sub-agent-card {
  padding: 6px 10px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}
</style>
