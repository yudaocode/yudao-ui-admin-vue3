<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'

import { getSimpleAuxiliaryTypeList } from '@/api/fms/config/auxiliary/type'
import { isIdType, parseId } from '@/utils'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsAuxiliaryTypeSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    multiple?: boolean
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    multiple: false,
    disabled: false,
    clearable: true,
    filterable: true,
    placeholder: '请选择辅助核算'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [value: number | number[] | undefined]
  loaded: [list: FmsAuxiliaryTypeRespVO[]]
}>()

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const auxiliaryTypeList = ref<FmsAuxiliaryTypeRespVO[]>([])

/** 选中变化 */
function handleChange(value: unknown) {
  if (Array.isArray(value)) {
    const typeIds = value.map(parseId).filter(isIdType)
    emit('update:modelValue', typeIds)
    emit('change', typeIds)
    return
  }
  const typeId = parseId(value)
  emit('update:modelValue', typeId)
  emit('change', typeId)
}

/** 加载辅助核算类别列表 */
async function getAuxiliaryTypeList() {
  if (!accountSetId.value) {
    auxiliaryTypeList.value = []
    return
  }
  loading.value = true
  try {
    auxiliaryTypeList.value = await getSimpleAuxiliaryTypeList(accountSetId.value)
    emit('loaded', auxiliaryTypeList.value)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => auxiliaryTypeList.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

watch(accountSetId, getAuxiliaryTypeList, { immediate: true })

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
    class="w-full"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="item in auxiliaryTypeList"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
    />
  </ElSelect>
</template>
