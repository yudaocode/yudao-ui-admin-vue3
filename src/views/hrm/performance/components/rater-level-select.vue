<script lang="ts" setup>
import { HRM_PERFORMANCE_RATER_MAX_LEVEL } from '@/utils/constants'
import { formatHrmPerformanceRaterLevel } from '@/views/hrm/utils'

defineOptions({ name: 'HrmPerformanceRaterLevelSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    raterType?: number
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: false,
    placeholder: '请选择层级'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [value: number | undefined]
}>() // 定义 modelValue 更新和 change 事件

const raterType = computed(() => props.raterType) // 评分人类型
const levels = Array.from({ length: HRM_PERFORMANCE_RATER_MAX_LEVEL }, (_, index) => index + 1) // 评分人层级选项
const selectValue = computed({
  get: () => props.modelValue,
  set: (value: number | undefined) => {
    emit('update:modelValue', value)
    emit('change', value)
  }
})

/** 格式化评分人层级 */
function format(value?: number) {
  const level = arguments.length > 0 ? value : props.modelValue
  return level != null && levels.includes(level)
    ? formatHrmPerformanceRaterLevel(raterType.value, level)
    : ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :placeholder="placeholder"
    class="w-full"
  >
    <ElOption
      v-for="level in levels"
      :key="level"
      :label="formatHrmPerformanceRaterLevel(raterType, level)"
      :value="level"
    />
  </ElSelect>
</template>
