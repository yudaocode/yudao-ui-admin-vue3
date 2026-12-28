<!-- IoT 场景联动规则选择器 -->
<script lang="ts" setup>
import type { IotSceneRuleRespVO } from '@/api/iot/rule/scene'

import { getSimpleSceneRuleList } from '@/api/iot/rule/scene'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'IotSceneRuleSelect' })

withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  {
    placeholder: '请选择场景联动规则'
  }
)
const modelValue = defineModel<number | number[]>() // 场景联动规则编号，多选时是编号数组

const loading = ref(false)
const list = ref<IotSceneRuleRespVO[]>([]) // 场景联动规则列表

/** 加载场景联动规则列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getSimpleSceneRuleList()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(getList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" :placeholder="placeholder" :loading="loading" filterable>
    <ElOption
      v-for="item in buildStatusOptions(list)"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
