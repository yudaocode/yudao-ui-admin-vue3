<!-- AI 工作流：知识检索节点配置；检索参数留空时使用知识库自身配置 -->
<script setup lang="ts">
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { KnowledgeSelect } from '@/views/ai/knowledge/components'

import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowKnowledgeNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择知识库后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const knowledgeSelectRef = ref<InstanceType<typeof KnowledgeSelect>>()

/** 选择知识库：回传名称 */
function handleKnowledgeChange(id?: number) {
  const name = knowledgeSelectRef.value?.format(id)
  if (id && name) {
    emit('resource-name', id, name)
  }
}

/** 点击变量：追加到查询内容 */
function handleInsert(reference: string) {
  config.value.query = (config.value.query || '') + reference
}
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="知识库" required>
      <KnowledgeSelect
        ref="knowledgeSelectRef"
        v-model="config.knowledgeId"
        class="w-full"
        @change="handleKnowledgeChange"
      />
    </ElFormItem>
    <ElFormItem label="查询内容" required>
      <ElInput
        v-model="config.query"
        type="textarea"
        :rows="4"
        placeholder="例如：{{start.question}}"
      />
    </ElFormItem>
    <ElFormItem label="检索模式">
      <ElSelect
        v-model="config.retrievalMode"
        class="w-full"
        placeholder="使用知识库配置"
        clearable
        :value-on-clear="undefined"
      >
        <ElOption
          v-for="item in getStringDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <div class="flex gap-8px">
      <ElFormItem label="返回数量 TopK" class="flex-1">
        <ElInputNumber
          v-model="config.topK"
          class="!w-full"
          :min="1"
          :max="20"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="知识库配置"
        />
      </ElFormItem>
      <ElFormItem label="相似度阈值" class="flex-1">
        <ElInputNumber
          v-model="config.similarityThreshold"
          class="!w-full"
          :min="0"
          :max="1"
          :step="0.05"
          :precision="2"
          :value-on-clear="null"
          controls-position="right"
          placeholder="知识库配置"
        />
      </ElFormItem>
    </div>
    <div class="flex gap-8px">
      <ElFormItem label="超时（秒）" class="flex-1">
        <ElInputNumber
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="60"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 30"
        />
      </ElFormItem>
      <ElFormItem label="失败重试次数" class="flex-1">
        <ElInputNumber
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 0"
        />
      </ElFormItem>
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（命中片段拼接）、<code v-pre>{{ 节点编号.chunks }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
