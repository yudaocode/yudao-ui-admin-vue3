<!-- AI 工作流：知识检索节点配置；检索参数留空时使用知识库自身配置 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="知识库" required>
      <el-select
        v-model="config.knowledgeId"
        class="w-full"
        placeholder="请选择知识库"
        filterable
        :loading="knowledgeLoading"
      >
        <el-option
          v-for="knowledge in knowledges"
          :key="knowledge.id"
          :label="knowledge.name"
          :value="knowledge.id!"
        />
      </el-select>
    </el-form-item>
    <el-form-item label="查询内容" required>
      <el-input
        v-model="config.query"
        type="textarea"
        :rows="4"
        placeholder="例如：{{start.question}}"
      />
    </el-form-item>
    <el-form-item label="检索模式">
      <el-select
        v-model="config.retrievalMode"
        class="w-full"
        placeholder="使用知识库配置"
        clearable
        :value-on-clear="undefined"
      >
        <el-option
          v-for="item in getStrDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </el-form-item>
    <div class="flex gap-8px">
      <el-form-item label="返回数量 TopK" class="flex-1">
        <el-input-number
          v-model="config.topK"
          class="!w-full"
          :min="1"
          :max="20"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="知识库配置"
        />
      </el-form-item>
      <el-form-item label="相似度阈值" class="flex-1">
        <el-input-number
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
      </el-form-item>
    </div>
    <div class="flex gap-8px">
      <el-form-item label="超时（秒）" class="flex-1">
        <el-input-number
          v-model="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="60"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 30"
        />
      </el-form-item>
      <el-form-item label="失败重试次数" class="flex-1">
        <el-input-number
          v-model="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="默认 0"
        />
      </el-form-item>
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（命中片段拼接）、<code v-pre>{{ 节点编号.chunks }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import { KnowledgeApi, type KnowledgeVO } from '@/api/ai1/knowledge'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import NodeReferenceTags from './NodeReferenceTags.vue'

/** AI 工作流：知识检索节点配置 */
defineOptions({ name: 'AiWorkflowKnowledgeNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const knowledges = ref<KnowledgeVO[]>([])
const knowledgeLoading = ref(false)

/** 点击变量：追加到查询内容 */
const handleInsert = (reference: string) => {
  config.value.query = (config.value.query || '') + reference
}

onMounted(async () => {
  knowledgeLoading.value = true
  try {
    knowledges.value = await KnowledgeApi.getKnowledgeSimpleList()
  } finally {
    knowledgeLoading.value = false
  }
})
</script>
