<script lang="ts" setup>
import type { HrmPerformanceAssessmentTemplateRespVO } from '@/api/hrm/performance/config/assessment-template'
import {
  getPerformanceAssessmentTemplate,
  getSimplePerformanceAssessmentTemplateList
} from '@/api/hrm/performance/config/assessment-template'

defineOptions({ name: 'HrmPerformanceAssessmentTemplateSelect' })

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
    placeholder: '请选择考核指标模板'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [value: number | undefined]
}>() // 定义 modelValue 更新和 change 事件

const loading = ref(false) // 选项的加载中
const templateList = ref<HrmPerformanceAssessmentTemplateRespVO[]>([]) // 模板列表
const selectedTemplate = ref<HrmPerformanceAssessmentTemplateRespVO>() // 当前回显的停用模板
const templateOptions = computed(() => {
  const options = templateList.value
  const currentTemplate = selectedTemplate.value
  if (!currentTemplate || options.some((template) => template.id === currentTemplate.id)) {
    return options
  }
  return [currentTemplate, ...options]
})
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => {
    emit('update:modelValue', value)
    emit('change', value)
  }
})

/** 补充当前选中的考核模板，支持已停用模板回显 */
async function ensureSelectedTemplate() {
  const templateId = props.modelValue
  selectedTemplate.value = undefined
  if (templateId == null || templateList.value.some((template) => template.id === templateId)) {
    return
  }
  const template = await getPerformanceAssessmentTemplate(templateId)
  if (props.modelValue === templateId && template?.id === templateId) {
    selectedTemplate.value = template
  }
}

/** 获得考核模板选项 */
async function getTemplateList() {
  loading.value = true
  try {
    templateList.value = await getSimplePerformanceAssessmentTemplateList()
    await ensureSelectedTemplate()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return templateOptions.value.find((template) => template.id === id)?.name ?? ''
}

watch(
  () => props.modelValue,
  () => {
    ensureSelectedTemplate()
  }
)

/** 初始化 */
onMounted(getTemplateList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
  >
    <ElOption
      v-for="template in templateOptions"
      :key="template.id"
      :label="template.name"
      :value="template.id"
    />
  </ElSelect>
</template>
