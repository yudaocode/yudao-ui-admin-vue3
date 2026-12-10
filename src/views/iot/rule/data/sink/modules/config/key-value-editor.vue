<script lang="ts" setup>
import { Delete, Plus } from '@element-plus/icons-vue'

import { isEmpty } from '@/utils/is'

interface KeyValueItem {
  key: string // 键
  value: string // 值
}

defineOptions({ name: 'KeyValueEditor' })

const props = defineProps<{
  modelValue?: Record<string, string> // 后端 HTTP 配置的 headers、query 可为空
  addButtonText: string // 添加按钮文字
}>()
const emit = defineEmits<{ 'update:modelValue': [value: Record<string, string>] }>()

const items = ref<KeyValueItem[]>([])

/** 添加键值项 */
function handleAdd() {
  items.value.push({ key: '', value: '' })
  updateModelValue()
}

/** 移除键值项 */
function handleRemove(index: number) {
  items.value.splice(index, 1)
  updateModelValue()
}

/** 同步键值项到 modelValue */
function updateModelValue() {
  const result: Record<string, string> = {}
  items.value.forEach((item) => {
    if (item.key) {
      result[item.key] = item.value
    }
  })
  emit('update:modelValue', result)
}

/** 监听项目变化 */
watch(items, updateModelValue, { deep: true })
watch(
  () => props.modelValue,
  (val) => {
    // 列表有值后以列表中的值为准
    if (!val || isEmpty(val) || !isEmpty(items.value)) {
      return
    }
    items.value = Object.entries(val).map(([key, value]) => ({ key, value }))
  }
)
</script>

<template>
  <div v-for="(item, index) in items" :key="index" class="flex mb-2 w-full">
    <el-input v-model="item.key" class="mr-2" placeholder="键" />
    <el-input v-model="item.value" placeholder="值" />
    <el-button class="ml-2" text type="danger" @click="handleRemove(index)">
      <el-icon>
        <Delete />
      </el-icon>
      删除
    </el-button>
  </div>
  <el-button text type="primary" @click="handleAdd">
    <el-icon>
      <Plus />
    </el-icon>
    {{ addButtonText }}
  </el-button>
</template>
