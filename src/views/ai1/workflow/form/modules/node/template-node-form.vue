<!-- AI 工作流：内容模板节点配置 -->
<template>
  <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
    模板内容，输出字段为 output
  </div>
  <el-input
    v-model="config.template"
    type="textarea"
    :rows="8"
    placeholder="例如：你好，{{start.name}}"
  />
  <NodeReferenceTags :references="references" @insert="handleInsert" />
</template>

<script setup lang="ts">
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：内容模板节点配置 */
defineOptions({ name: 'AiWorkflowTemplateNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

/** 点击变量：追加到模板末尾 */
const handleInsert = (reference: string) => {
  config.value.template = (config.value.template || '') + reference
}
</script>
