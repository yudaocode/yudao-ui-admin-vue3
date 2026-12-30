<!-- TMS 司机选择器 -->
<script lang="ts" setup>
import type { TmsDriverRespVO } from '@/api/tms/md/driver'

import { getSimpleDriverList } from '@/api/tms/md/driver'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'TmsDriverSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    includeDisabled?: boolean // 是否可选择已停用的司机
    ownershipType?: number // 归属，参见 TmsOwnershipTypeEnum 枚举
    carrierId?: number // 承运商编号
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  { disabled: false, clearable: true, placeholder: '请选择司机' }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: TmsDriverRespVO | undefined]
}>()

const loading = ref(false)
const list = ref<(TmsDriverRespVO & { disabled: boolean })[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value || undefined)
})

/** 加载司机选项 */
async function loadList() {
  loading.value = true
  try {
    const options = await getSimpleDriverList(props.ownershipType, props.carrierId)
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

/** 司机姓名，已停用时补充说明 */
function formatName(item: { name: string; disabled: boolean }) {
  return item.disabled ? `${item.name}（已停用）` : item.name
}

/** 格式化选中值 */
function format(value?: number) {
  return list.value.find((item) => item.id === value)?.name ?? ''
}

watch(() => [props.ownershipType, props.carrierId], loadList)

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
      :label="formatName(item)"
      :value="item.id"
    >
      <div class="flex items-center justify-between gap-12px">
        <span>{{ formatName(item) }}（{{ item.licenseType }}）</span>
        <span class="text-12px text-gray-400">{{ item.mobile }}</span>
      </div>
    </ElOption>
  </ElSelect>
</template>
