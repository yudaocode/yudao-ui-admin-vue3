<!-- AI 工作流：思维导图节点配置。复用思维导图创作的系统提示词，输出最多四级标题的 Markdown -->
<script setup lang="ts">
import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { ModelSelect } from '@/views/ai/model/components'
import { WORKFLOW_MEDIA_TIMEOUTS } from '@/views/ai/workflow/utils'

import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowMindMapNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择模型后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_MEDIA_TIMEOUTS[AiWorkflowNodeTypeEnum.MINDMAP]
const modelSelectRef = ref<InstanceType<typeof ModelSelect>>()

/** 选择模型：回传名称 */
function handleModelChange(id?: number) {
  const name = modelSelectRef.value?.format(id)
  if (id && name) {
    emit('resource-name', id, name)
  }
}

/** 点击变量：追加到主题 */
function handleInsert(reference: string) {
  config.value.prompt = (config.value.prompt || '') + reference
}
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="对话模型" required>
      <ModelSelect
        ref="modelSelectRef"
        v-model="config.modelId"
        class="w-full"
        :type="AiModelTypeEnum.CHAT"
        placeholder="请选择对话模型"
        @change="handleModelChange"
      />
    </ElFormItem>
    <ElFormItem label="主题" required>
      <ElInput
        v-model="config.prompt"
        type="textarea"
        :rows="6"
        placeholder="例如：把 {{llm_1.text}} 整理成思维导图"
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
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      复用思维导图：记录在「我的思维导图」，用量记入请求日志；失败不重试，停止、超时会取消生成
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（Markdown）、<code v-pre>{{ 节点编号.mindMapId }}</code
      >、<code v-pre>{{ 节点编号.usage.totalTokens }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
