<!-- AI 工作流：结束节点配置。工作流输出，值可引用前序节点 -->
<template>
  <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
    工作流输出，值可引用前序节点
  </div>
  <div
    v-for="(item, index) in config.outputs"
    :key="index"
    class="mb-8px flex items-center gap-8px"
  >
    <el-input v-model="item.name" class="w-100px!" placeholder="名称" />
    <el-input v-model="item.value" placeholder="值" @focus="focusedIndex = Number(index)" />
    <el-button link type="danger" @click="config.outputs.splice(index, 1)">
      <Icon icon="ep:delete" />
    </el-button>
  </div>
  <el-button plain @click="handleAdd">添加输出</el-button>
  <NodeReferenceTags :references="references" @insert="handleInsert" />
</template>

<script setup lang="ts">
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：结束节点配置 */
defineOptions({ name: 'AiWorkflowEndNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const focusedIndex = ref(0) // 最近编辑的输出下标，点击变量时追加到该输出

/** 添加输出 */
const handleAdd = () => {
  if (!Array.isArray(config.value.outputs)) {
    config.value.outputs = []
  }
  config.value.outputs.push({ name: '', value: '' })
}

/** 点击变量：追加到最近编辑的输出值 */
const handleInsert = (reference: string) => {
  const outputs = config.value.outputs || []
  const output = outputs[focusedIndex.value] || outputs[0]
  if (output) {
    output.value = (output.value || '') + reference
  }
}
</script>
