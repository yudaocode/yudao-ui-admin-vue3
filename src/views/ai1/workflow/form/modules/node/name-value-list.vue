<!-- AI 工作流：名称、值列表（HTTP 查询参数、请求头、表单字段，JS 代码的输入变量），值可以包含引用 -->
<template>
  <div class="w-full">
    <div v-for="(item, index) in items" :key="index" class="mb-8px flex items-center gap-8px">
      <el-input v-model="item.name" class="w-110px! shrink-0" :placeholder="namePlaceholder" />
      <el-input
        v-model="item.value"
        :placeholder="valuePlaceholder"
        @focus="emit('focus', field, Number(index))"
      />
      <el-button link type="danger" @click="items.splice(index, 1)">
        <Icon icon="ep:delete" />
      </el-button>
    </div>
    <el-button plain size="small" @click="handleAdd">添加</el-button>
  </div>
</template>

<script setup lang="ts">
import type { WorkflowNameValue } from '../../../utils/node'

/** AI 工作流：名称、值列表 */
defineOptions({ name: 'AiWorkflowNameValueList' })

withDefaults(
  defineProps<{
    field: string // 配置字段名，聚焦时回传，用于插入变量
    namePlaceholder?: string
    valuePlaceholder?: string
  }>(),
  { namePlaceholder: '名称', valuePlaceholder: '值，可引用变量' }
)

const emit = defineEmits<{
  focus: [field: string, index: number]
}>()

const model = defineModel<WorkflowNameValue[]>()
/** 列表：缺省时视为空数组 */
const items = computed(() => model.value || [])

/** 添加一项：缺省时先建数组 */
const handleAdd = () => {
  if (!Array.isArray(model.value)) {
    model.value = []
  }
  model.value.push({ name: '', value: '' })
}
</script>
