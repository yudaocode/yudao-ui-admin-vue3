<script setup lang="ts">
import type { OaOfficialDocTemplateRespVO } from '@/api/oa/officialdoc/template'
import { parseId } from '@/utils'

import { getSimpleOfficialDocTemplateList } from '@/api/oa/officialdoc/template'

defineOptions({ name: 'OaOfficialDocTemplateSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    filterable: true,
    placeholder: '请选择套红模板'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [value: number | undefined]
}>()

const templates = ref<OaOfficialDocTemplateRespVO[]>([]) // 套红模板列表
const loading = ref(false) // 列表的加载中

/** 选中变化 */
function handleChange(value: unknown) {
  emit('update:modelValue', parseId(value))
  emit('change', parseId(value))
}

/** 获得套红模板列表 */
async function getList() {
  loading.value = true
  try {
    templates.value = await getSimpleOfficialDocTemplateList()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return templates.value.find((template) => template.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :loading="loading"
    :placeholder="placeholder"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="template in templates"
      :key="template.id"
      :value="template.id!"
      :label="template.name"
    />
  </ElSelect>
</template>
