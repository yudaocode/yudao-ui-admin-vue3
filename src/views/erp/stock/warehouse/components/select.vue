<!-- 仓库选择器：停用仓库置底且不可选，父级已加载列表时通过 options 共用 -->
<script lang="ts" setup>
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { getSimpleWarehouseList } from '@/api/erp/stock/warehouse'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ErpWarehouseSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: ErpWarehouseRespVO[] // 父级已加载的仓库列表，传入（含空数组）时不再自行请求
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    options: undefined,
    clearable: true,
    placeholder: '请选择仓库'
  }
)
const emit = defineEmits<{
  change: [warehouse: ErpWarehouseRespVO | undefined]
}>()
const modelValue = defineModel<number>() // 仓库编号

const warehouseList = ref<ErpWarehouseRespVO[]>([])
const warehouseOptions = computed(() => buildStatusOptions(props.options ?? warehouseList.value))

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    warehouseOptions.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return warehouseOptions.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  warehouseList.value = await getSimpleWarehouseList()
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
      v-for="item in warehouseOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
