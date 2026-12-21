<!-- IoT 告警配置选择器 -->
<script lang="ts" setup>
import type { IotAlertConfigRespVO } from '@/api/iot/alert/config'

import { getSimpleAlertConfigList } from '@/api/iot/alert/config'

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
const list = ref<IotAlertConfigRespVO[]>([]) // 已启用的告警配置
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

/** 初始化 */
onMounted(getList)
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    :loading="loading"
    filterable
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
