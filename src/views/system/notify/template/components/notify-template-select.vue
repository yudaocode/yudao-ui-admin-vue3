<script setup lang="ts">
import type { NotifyTemplateSimpleRespVO } from '@/api/system/notify/template'

import { getSimpleNotifyTemplateList } from '@/api/system/notify/template'

defineOptions({ name: 'NotifyTemplateSelect' })

withDefaults(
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

/** 初始化 */
onMounted(loadTemplateList)
</script>

<template>
  <el-select
    :model-value="modelValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :loading="loading"
    class="w-full"
    filterable
    clearable
    @update:model-value="handleChange"
  >
    <el-option
      v-for="template in templateList"
      :key="template.id"
      :label="`${template.name}（${template.code}）`"
      :value="template.code"
    />
  </el-select>
</template>
