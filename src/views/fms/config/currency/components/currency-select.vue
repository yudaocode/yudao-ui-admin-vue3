<script lang="ts" setup>
import type { FmsCurrencyRespVO } from '@/api/fms/config/currency'

import { getSimpleCurrencyList } from '@/api/fms/config/currency'
import { isIdType, parseId } from '@/utils'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsCurrencySelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    multiple?: boolean
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    excludeStandard?: boolean
    placeholder?: string
  }>(),
  {
    multiple: false,
    disabled: false,
    clearable: true,
    filterable: true,
    excludeStandard: false,
    placeholder: '请选择币别'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const list = ref<FmsCurrencyRespVO[]>([])
const currencyList = computed(() =>
  props.excludeStandard ? list.value.filter((item) => !item.standard) : list.value
)

/** 选中变化 */
function handleChange(value: unknown) {
  if (Array.isArray(value)) {
    emit('update:modelValue', value.map(parseId).filter(isIdType))
    return
  }
  emit('update:modelValue', parseId(value))
}

/** 加载币别列表 */
async function loadCurrencyList() {
  if (!accountSetId.value) {
    list.value = []
    return
  }
  loading.value = true
  try {
    list.value = await getSimpleCurrencyList(accountSetId.value)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => {
      const item = currencyList.value.find((option) => option.id === id)
      return item ? `${item.code} ${item.name}` : ''
    })
    .filter(Boolean)
    .join('、')
}

watch(accountSetId, loadCurrencyList, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :loading="loading"
    :model-value="modelValue"
    :multiple="multiple"
    :placeholder="placeholder"
    collapse-tags
    collapse-tags-tooltip
    class="!w-1/1"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="item in currencyList"
      :key="item.id"
      :label="`${item.code} ${item.name}`"
      :value="item.id!"
    />
  </ElSelect>
</template>
