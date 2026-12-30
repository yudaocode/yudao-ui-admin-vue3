<script lang="ts" setup>
import type { FmsAuxiliaryItemRespVO } from '@/api/fms/config/auxiliary/item'

import { getSimpleAuxiliaryItemList } from '@/api/fms/config/auxiliary/item'
import { isIdType, parseId } from '@/utils'
import { buildStatusOptions } from '@/utils/format'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsAuxiliaryItemSelect' })

const props = withDefaults(
  defineProps<{
    auxiliaryTypeId?: number // 辅助核算类别编号
    modelValue?: number | number[]
    multiple?: boolean
    options?: FmsAuxiliaryItemRespVO[] // 父级已加载的项目，传入后（含空数组）不再自查
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    filterable: true,
    multiple: false,
    placeholder: '请选择'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [item: FmsAuxiliaryItemRespVO | FmsAuxiliaryItemRespVO[] | undefined]
}>()

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const loadedList = ref<FmsAuxiliaryItemRespVO[]>([]) // 未传 options 时查询的项目
const auxiliaryItemList = computed(() => props.options ?? loadedList.value)
const auxiliaryItemOptions = computed(() => buildStatusOptions(auxiliaryItemList.value)) // 下拉选项，停用项置底并禁用

/** 选中变化 */
function handleChange(value: unknown) {
  if (Array.isArray(value)) {
    const itemIds = value.map(parseId).filter(isIdType)
    emit('update:modelValue', itemIds)
    emit(
      'change',
      auxiliaryItemList.value.filter((item) => itemIds.includes(item.id))
    )
    return
  }
  const itemId = parseId(value)
  emit('update:modelValue', itemId)
  emit(
    'change',
    auxiliaryItemList.value.find((item) => item.id === itemId)
  )
}

/** 加载辅助核算项目列表 */
async function getAuxiliaryItemList() {
  if (props.options) {
    return
  }
  if (!accountSetId.value || !props.auxiliaryTypeId) {
    loadedList.value = []
    return
  }
  loading.value = true
  try {
    loadedList.value = await getSimpleAuxiliaryItemList(accountSetId.value, props.auxiliaryTypeId)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => {
      const item = auxiliaryItemList.value.find((option) => option.id === id)
      return item ? `${item.code} ${item.name}` : ''
    })
    .filter(Boolean)
    .join('、')
}

watch([accountSetId, () => props.auxiliaryTypeId], getAuxiliaryItemList, { immediate: true })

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
    class="w-full"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="item in auxiliaryItemOptions"
      :key="item.id"
      :disabled="item.disabled"
      :label="`${item.code} ${item.name}`"
      :value="item.id"
    />
    <template v-if="$slots.footer" #footer>
      <slot name="footer"></slot>
    </template>
  </ElSelect>
</template>
