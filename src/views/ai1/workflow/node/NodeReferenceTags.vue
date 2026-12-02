<!-- AI 工作流：可引用变量，点击插入到当前编辑的字段 -->
<template>
  <div v-if="references.length > 0" class="mt-12px">
    <div class="mb-6px text-13px text-[var(--el-text-color-secondary)]">
      可引用变量（点击插入到最近编辑的输入框）
    </div>
    <el-tag
      v-for="reference in references"
      :key="reference"
      class="mb-6px mr-6px cursor-pointer"
      type="info"
      @click="emit('insert', reference)"
    >
      {{ reference }}
    </el-tag>
  </div>
</template>

<script setup lang="ts">
/** AI 工作流：可引用变量 */
defineOptions({ name: 'AiWorkflowNodeReferenceTags' })

defineProps<{
  references: string[]
}>()

const emit = defineEmits<{
  insert: [reference: string]
}>()
</script>
