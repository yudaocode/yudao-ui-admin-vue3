<!-- 自定义正则：选择预设后回填正则与提示，仍可自由修改 -->
<script lang="ts" setup>
import { SurveyTextPatternOptions } from '@/utils/constants'
import { createSurveyPattern } from '@/views/survey/components/schema'

defineOptions({ name: 'SurveyDesignerPatternField' })

const props = defineProps<{
  modelValue: string // 正则
  maxlength?: number // 最大字数
  placeholder?: string // 占位提示
}>()

const emit = defineEmits<{ change: [patch: Record<string, unknown>, input?: boolean] }>()

const preset = computed(
  () => SurveyTextPatternOptions.find((item) => item.value === props.modelValue)?.value
) // 与当前正则相同的预设
const invalid = computed(() => !!props.modelValue && !createSurveyPattern(props.modelValue))

/** 选择预设，回填正则与提示；清空时一并移除 */
function handlePreset(value?: string) {
  const item = SurveyTextPatternOptions.find((option) => option.value === value)
  emit('change', { pattern: item?.value, patternMessage: item?.message })
}
</script>

<template>
  <ElSelect
    :model-value="preset"
    clearable
    placeholder="选择预设"
    aria-label="预设正则"
    class="mb-8px !w-full"
    @change="handlePreset"
  >
    <ElOption
      v-for="item in SurveyTextPatternOptions"
      :key="item.label"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
  <ElInput
    :model-value="modelValue"
    :maxlength="maxlength"
    :placeholder="placeholder"
    @update:model-value="(value) => emit('change', { pattern: value || undefined }, true)"
  />
  <div v-if="invalid" class="w-full text-12px text-[var(--el-color-danger)] leading-20px">
    正则语法不正确
  </div>
</template>
