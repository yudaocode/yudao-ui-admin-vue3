<!-- AI 工作流：渠道消息节点配置。往消息渠道（飞书、钉钉、企业微信、邮件等）推送一条消息 -->
<script setup lang="ts">
import type { AiChannelRespVO } from '@/api/ai/channel'

import { getSimpleChannelList } from '@/api/ai/channel'
import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { WORKFLOW_TOOL_TIMEOUTS } from '@/views/ai/workflow/utils'

import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowChannelNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择消息渠道后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.CHANNEL]
const channels = ref<AiChannelRespVO[]>([])
const loading = ref(false)
const focusedField = ref<'title' | 'content'>('content')

/** 选择消息渠道：回传名称 */
function handleChannelChange(id?: number) {
  const name = channels.value.find((channel) => channel.id === id)?.name
  if (id && name) {
    emit('resource-name', id, name)
  }
}

/** 点击变量：追加到最近聚焦的标题或内容 */
function handleInsert(reference: string) {
  const field = focusedField.value
  config.value[field] = (config.value[field] || '') + reference
}

/** 加载可用的消息渠道 */
async function getChannelList() {
  loading.value = true
  try {
    channels.value = await getSimpleChannelList()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getChannelList)
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="消息渠道" required>
      <ElSelect
        v-model="config.channelId"
        class="w-full"
        placeholder="请选择消息渠道"
        filterable
        :loading="loading"
        data-testid="workflow-channel-select"
        @change="handleChannelChange"
      >
        <ElOption
          v-for="channel in channels"
          :key="channel.id"
          :label="channel.name"
          :value="channel.id!"
        >
          <span>{{ channel.name }}</span>
          <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
            {{ getDictLabel(DICT_TYPE.AI_CHANNEL_TYPE, channel.type) }}
          </span>
        </ElOption>
      </ElSelect>
      <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        列出你自己的、已启用的消息渠道；运行时按发起用户校验，其他人运行这个工作流时不能使用你的渠道
      </div>
    </ElFormItem>
    <ElFormItem label="标题">
      <ElInput
        v-model="config.title"
        placeholder="可选，例如：{{start.title}}"
        maxlength="200"
        @focus="focusedField = 'title'"
      />
    </ElFormItem>
    <ElFormItem label="消息内容" required>
      <ElInput
        v-model="config.content"
        type="textarea"
        :rows="6"
        placeholder="例如：{{llm_1.text}}"
        @focus="focusedField = 'content'"
      />
    </ElFormItem>
    <ElFormItem label="超时（秒）">
      <ElInputNumber
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        :placeholder="`默认 ${timeout.default}`"
      />
    </ElFormItem>
    <div class="text-12px leading-18px text-[var(--el-text-color-secondary)]">
      推送失败时节点失败，不重试；输出：<code v-pre>{{ 节点编号.success }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
