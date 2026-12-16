<!-- AI 工作流：工具的入参结构说明（MCP 调用、工具执行节点），来自工具的入参 JSON Schema -->
<template>
  <div
    v-if="schemaArguments.length > 0"
    class="mt-4px w-full text-12px leading-18px text-[var(--el-text-color-secondary)]"
  >
    <div v-for="item in schemaArguments" :key="item.name" class="truncate">
      <span :class="{ 'text-[var(--el-color-danger)]': item.required }">
        {{ item.required ? '*' : '' }}{{ item.name }}
      </span>
      <span v-if="item.type">（{{ item.type }}）</span>
      <span v-if="item.description">：{{ item.description }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
/** AI 工作流：工具的入参结构说明 */
defineOptions({ name: 'AiWorkflowSchemaArgumentHint' })

defineProps<{
  schemaArguments: { name: string; type?: string; description?: string; required: boolean }[]
}>()
</script>
