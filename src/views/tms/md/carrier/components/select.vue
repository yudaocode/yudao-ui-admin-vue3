<!-- TMS 承运商选择器 -->
<script lang="ts" setup>
import type { TmsCarrierRespVO } from '@/api/tms/md/carrier'

import { getSimpleCarrierList } from '@/api/tms/md/carrier'
import { DICT_TYPE } from '@/utils/constants'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'TmsCarrierSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    includeDisabled?: boolean // 是否可选择已停用的承运商
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  { disabled: false, clearable: true, placeholder: '请选择承运商' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: TmsCarrierRespVO | undefined]
}>()

const loading = ref(false)
const list = ref<(TmsCarrierRespVO & { disabled: boolean })[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 加载承运商选项 */
async function loadList() {
  loading.value = true
  try {
    list.value = buildStatusOptions(await getSimpleCarrierList())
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
      <div class="flex items-center justify-between gap-12px">
        <span>{{ item.name }}{{ item.disabled ? '（已停用）' : '' }}</span>
        <DictTag v-if="item.certState" :type="DICT_TYPE.TMS_CERT_STATE" :value="item.certState" />
      </div>
    </ElOption>
  </ElSelect>
</template>
