<script lang="ts" setup>
import type { HrmSalaryChangeTemplateRespVO } from '@/api/hrm/salary/config/change-template'
import { getSalaryChangeTemplateList } from '@/api/hrm/salary/config/change-template'

defineOptions({ name: 'HrmSalaryChangeTemplateSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '全部薪资项'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [value: number | undefined]
}>() // 定义 modelValue 更新和 change 事件

const loading = ref(false) // 调薪模板列表的加载中
const templateList = ref<HrmSalaryChangeTemplateRespVO[]>([]) // 调薪模板列表

/** 选中变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 初始化调薪模板 */
async function init() {
  if (templateList.value.length === 0) {
    loading.value = true
    try {
      templateList.value = await getSalaryChangeTemplateList()
    } finally {
      loading.value = false
    }
  }
  return templateList.value
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return templateList.value.find((template) => template.id === id)?.name ?? ''
}

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, init })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    filterable
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="template in templateList"
      :key="template.id"
      :label="template.name"
      :value="template.id as number"
    >
      <span>{{ template.name }}</span>
      <ElTag v-if="template.defaultStatus" type="success" size="small" class="ml-8px"> 默认 </ElTag>
    </ElOption>
  </ElSelect>
</template>
