<!-- AI 工作流：开始节点配置。输入参数即运行时填写的调用参数 -->
<template>
  <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
    输入参数，引用方式：<code v-pre>{{ start.参数名 }}</code
    >；参数名只能包含字母、数字、下划线、中划线
  </div>
  <div
    v-for="(item, index) in config.parameters"
    :key="index"
    class="mb-8px flex items-center gap-8px"
  >
    <el-input v-model="item.name" placeholder="参数名" />
    <el-checkbox v-model="item.required">必填</el-checkbox>
    <el-button link type="danger" @click="config.parameters.splice(index, 1)">
      <Icon icon="ep:delete" />
    </el-button>
  </div>
  <el-button plain @click="handleAdd">添加参数</el-button>
</template>

<script setup lang="ts">
/** AI 工作流：开始节点配置 */
defineOptions({ name: 'AiWorkflowStartNodeForm' })

const config = defineModel<Record<string, any>>('config', { required: true })

/** 添加参数 */
const handleAdd = () => {
  if (!Array.isArray(config.value.parameters)) {
    config.value.parameters = []
  }
  config.value.parameters.push({ name: '', required: false })
}
</script>
