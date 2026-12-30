<!-- 产品单位选择器 -->
<script lang="ts" setup>
import type { ErpProductUnitRespVO } from '@/api/erp/product/unit'

import { getSimpleProductUnitList } from '@/api/erp/product/unit'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ErpProductUnitSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    clearable: true,
    placeholder: '请选择单位'
  }
)
const emit = defineEmits<{
  change: [unit: ErpProductUnitRespVO | undefined]
}>()
const modelValue = defineModel<number>() // 产品单位编号

const unitList = ref<(ErpProductUnitRespVO & { disabled: boolean })[]>([])

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    unitList.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return unitList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  unitList.value = buildStatusOptions(await getSimpleProductUnitList())
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :placeholder="placeholder"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in unitList"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
