<!-- TMS 货主选择器 -->
<script lang="ts" setup>
import type { TmsCustomerRespVO } from '@/api/tms/md/customer'

import { getSimpleCustomerList } from '@/api/tms/md/customer'
import { CommonStatusEnum } from '@/utils/constants'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'TmsCustomerSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    includeDisabled?: boolean // 财务可选择已停用的往来方
    enabledOnly?: boolean // 搜索或只需启用档案的场景
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  { disabled: false, clearable: true, placeholder: '请选择货主' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: TmsCustomerRespVO | undefined]
}>()

const loading = ref(false)
const list = ref<(TmsCustomerRespVO & { disabled: boolean })[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 加载货主选项 */
async function loadList() {
  loading.value = true
  try {
    const status = props.enabledOnly ? CommonStatusEnum.ENABLE : undefined
    const options = await getSimpleCustomerList(undefined, status)
    list.value = buildStatusOptions(options)
  } finally {
    loading.value = false
  }
}

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    list.value.find((item) => item.id === value)
  )
}

/** 格式化选中值 */
function format(value?: number) {
  return list.value.find((item) => item.id === value)?.name ?? ''
}

/** 初始化 */
onMounted(loadList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :disabled="!includeDisabled && item.disabled"
      :label="item.disabled ? item.name + '（已停用）' : item.name"
      :value="item.id"
    >
      <span>{{ item.name }}{{ item.disabled ? '（已停用）' : '' }}</span>
      <span class="ml-8px text-12px text-gray-400">{{ item.code }}</span>
    </ElOption>
  </ElSelect>
</template>
