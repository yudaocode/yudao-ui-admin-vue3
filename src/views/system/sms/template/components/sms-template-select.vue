<script lang="ts" setup>
import type { SmsTemplateSimpleRespVO } from '@/api/system/sms/smsTemplate'

import { getSimpleSmsTemplateList } from '@/api/system/sms/smsTemplate'

/** 短信模板下拉选择器，绑定值是模板编码 */
defineOptions({ name: 'SmsTemplateSelect' })

withDefaults(
  defineProps<{
    disabled?: boolean
    modelValue?: string
    placeholder?: string
  }>(),
  {
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择短信模板'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value?: string]
  change: [value?: string]
}>()

const loading = ref(false)
const templateList = ref<SmsTemplateSimpleRespVO[]>([])

/** 选中变化 */
function handleChange(value?: string) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 加载短信模板选项 */
async function loadTemplateList() {
  loading.value = true
  try {
    templateList.value = await getSimpleSmsTemplateList()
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
