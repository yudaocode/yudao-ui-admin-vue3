<script setup lang="ts">
import type { NotifyTemplateSimpleRespVO } from '@/api/system/notify/template'

import { getSimpleNotifyTemplateList } from '@/api/system/notify/template'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'NotifyTemplateSelect' })

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    modelValue?: string
    placeholder?: string
  }>(),
  {
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择站内信模板'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value?: string]
  change: [value?: string]
}>()

const loading = ref(false)
const templateList = ref<NotifyTemplateSimpleRespVO[]>([])
const options = computed(() => buildStatusOptions(templateList.value)) // 停用项置底并禁用

/** 选中变化 */
function handleChange(value?: string) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 加载站内信模板选项 */
async function loadTemplateList() {
  loading.value = true
  try {
    templateList.value = await getSimpleNotifyTemplateList()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: string) {
  const code = arguments.length > 0 ? value : props.modelValue
  const template = templateList.value.find((item) => item.code === code)
  return template ? `${template.name}（${template.code}）` : ''
}

/** 初始化 */
onMounted(loadTemplateList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :loading="loading"
    class="w-full"
    filterable
    clearable
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="template in options"
      :key="template.id"
      :label="`${template.name}（${template.code}）`"
      :value="template.code"
      :disabled="template.disabled"
    />
  </ElSelect>
</template>
