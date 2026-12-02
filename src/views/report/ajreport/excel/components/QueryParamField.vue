<!--
 * 查询参数的一个控件（上游跟进 UP-F01、AF.01、AF.02）：Excel 查看器（含匿名分享）共用。
 * 按查看设置的控件类型显示日期、日期时间、下拉（字典或固定选项，可多选）、数字或文本；没有设置时为文本框，同旧报表。
 * 值的格式不变：日期为 YYYY-MM-DD、日期时间为 YYYY-MM-DD HH:mm:ss；数字框的值仍是文本（0 原样提交），
 * 多选为数组，由调用方按英文逗号拼接后提交
 !-->
<template>
  <el-date-picker
    v-if="config?.type === AJ_EXCEL_PARAM_TYPE.DATE || config?.type === AJ_EXCEL_PARAM_TYPE.DATETIME"
    :model-value="modelValue"
    :class="widthClass"
    :type="config.type"
    :value-format="config.type === AJ_EXCEL_PARAM_TYPE.DATE ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'"
    :size="size"
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  />
  <el-select
    v-else-if="config?.type === AJ_EXCEL_PARAM_TYPE.SELECT && config.options"
    :model-value="modelValue"
    :class="widthClass"
    :multiple="!!config.multiple"
    :size="size"
    :placeholder="placeholder"
    collapse-tags
    clearable
    filterable
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-option
      v-for="option in config.options"
      :key="option.value"
      :label="option.label"
      :value="option.value"
    />
  </el-select>
  <el-input
    v-else
    :model-value="modelValue"
    :class="widthClass"
    :type="config?.type === AJ_EXCEL_PARAM_TYPE.NUMBER ? 'number' : 'text'"
    :size="size"
    :placeholder="placeholder"
    clearable
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script lang="ts" setup>
import type { AjExcelParamConfig } from '@/api/report/ajreport/excel'
import { AJ_EXCEL_PARAM_TYPE } from '../../utils/constants'

defineOptions({ name: 'AjQueryParamField' })

defineProps({
  modelValue: {
    // null（模板已有的 NULL、清空的日期）、undefined 不做类型检查
    type: [String, Number, Array] as PropType<any>,
    default: undefined
  },
  config: {
    type: Object as PropType<AjExcelParamConfig | undefined>,
    default: undefined
  },
  size: {
    type: String as PropType<'' | 'default' | 'small' | 'large'>,
    default: 'default'
  },
  widthClass: {
    type: String,
    default: '!w-full'
  },
  placeholder: {
    type: String,
    default: ''
  }
})

const emit = defineEmits<{ (e: 'update:modelValue', value: any): void }>()
</script>
