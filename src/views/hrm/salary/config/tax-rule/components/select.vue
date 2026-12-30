<script lang="ts" setup>
import type { HrmSalaryTaxRuleRespVO } from '@/api/hrm/salary/config/tax-rule'
import { getSalaryTaxRuleList } from '@/api/hrm/salary/config/tax-rule'

defineOptions({ name: 'HrmSalaryTaxRuleSelect' })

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
    placeholder: '请选择计税规则'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [taxRule: HrmSalaryTaxRuleRespVO | undefined]
}>() // 定义 modelValue 更新和 change 事件

const loading = ref(false) // 计税规则列表的加载中
const taxRuleOptions = ref<(HrmSalaryTaxRuleRespVO & { id: number })[]>([]) // 计税规则列表

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
}) // 当前选中的计税规则

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    taxRuleOptions.value.find((taxRule) => taxRule.id === value)
  )
}

/** 获得计税规则列表 */
async function getTaxRuleList() {
  loading.value = true
  try {
    const data = await getSalaryTaxRuleList()
    taxRuleOptions.value = data.filter(
      (taxRule): taxRule is HrmSalaryTaxRuleRespVO & { id: number } => taxRule.id !== undefined
    )
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return taxRuleOptions.value.find((taxRule) => taxRule.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getTaxRuleList)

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
    @change="handleChange"
  >
    <ElOption
      v-for="taxRule in taxRuleOptions"
      :key="taxRule.id"
      :label="taxRule.name"
      :value="taxRule.id"
    />
  </ElSelect>
</template>
