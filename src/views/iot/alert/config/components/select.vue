<!-- IoT 告警配置选择器 -->
<script lang="ts" setup>
import type { IotAlertConfigRespVO } from '@/api/iot/alert/config'

import { getSimpleAlertConfigList } from '@/api/iot/alert/config'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'IotAlertConfigSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number // 告警配置编号
    placeholder?: string
  }>(),
  {
    placeholder: '请选择告警配置'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const loading = ref(false)
const list = ref<IotAlertConfigRespVO[]>([]) // 告警配置列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 加载告警配置列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getSimpleAlertConfigList()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    :loading="loading"
    filterable
  >
    <ElOption
      v-for="item in buildStatusOptions(list)"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
