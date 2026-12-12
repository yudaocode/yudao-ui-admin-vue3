<!-- 值输入组件 -->
<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import { IoTDataSpecsDataTypeEnum } from '@/utils/constants'
import { IotRuleSceneTriggerConditionParameterOperatorEnum } from '@/views/iot/utils/constants'

defineOptions({ name: 'ValueInput' })

const props = defineProps<{
  modelValue?: string // 输入值，范围和列表以逗号分隔
  propertyType?: string // 属性数据类型
  operator?: string // 操作符
  propertyConfig?: any // 属性配置
}>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const localValue = useVModel(props, 'modelValue', emit, {
  defaultValue: ''
})

const isRangeOperator = computed(() =>
  [
    IotRuleSceneTriggerConditionParameterOperatorEnum.BETWEEN.value,
    IotRuleSceneTriggerConditionParameterOperatorEnum.NOT_BETWEEN.value
  ].some((operator) => operator === props.operator)
)

const rangeStart = ref('')
const rangeEnd = ref('')
const dateValue = ref('')
const numberValue = ref<number>()

const enumOptions = computed(() => {
  if (props.propertyConfig?.enum) {
    return props.propertyConfig.enum.map((item: any) => ({
      label: item.name || item.label || item.value,
      value: item.value
    }))
  }
  return []
})

const listPreview = computed(() => {
  if (
    props.operator === IotRuleSceneTriggerConditionParameterOperatorEnum.IN.value &&
    localValue.value
  ) {
    return localValue.value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item)
  }
  return []
})

/** 判断是否为数字类型 */
function isNumericType() {
  return [
    IoTDataSpecsDataTypeEnum.INT,
    IoTDataSpecsDataTypeEnum.FLOAT,
    IoTDataSpecsDataTypeEnum.DOUBLE
  ].includes((props.propertyType || '') as any)
}

/** 获取输入框类型 */
function getInputType() {
  switch (props.propertyType) {
    case IoTDataSpecsDataTypeEnum.INT:
    case IoTDataSpecsDataTypeEnum.FLOAT:
    case IoTDataSpecsDataTypeEnum.DOUBLE:
      return 'number'
    default:
      return 'text'
  }
}

/** 获取占位符文本 */
function getPlaceholder() {
  const typeMap = {
    [IoTDataSpecsDataTypeEnum.TEXT]: '请输入字符串',
    [IoTDataSpecsDataTypeEnum.INT]: '请输入整数',
    [IoTDataSpecsDataTypeEnum.FLOAT]: '请输入浮点数',
    [IoTDataSpecsDataTypeEnum.DOUBLE]: '请输入双精度数',
    [IoTDataSpecsDataTypeEnum.STRUCT]: '请输入 JSON 格式数据',
    [IoTDataSpecsDataTypeEnum.ARRAY]: '请输入数组格式数据'
  }
  return typeMap[props.propertyType || ''] || '请输入值'
}

/** 获取数字精度 */
function getPrecision() {
  return props.propertyType === IoTDataSpecsDataTypeEnum.INT ? 0 : 2
}

/** 获取数字步长 */
function getStep() {
  return props.propertyType === IoTDataSpecsDataTypeEnum.INT ? 1 : 0.1
}

/** 获取最小值 */
function getMin() {
  return props.propertyConfig?.min || undefined
}

/** 获取最大值 */
function getMax() {
  return props.propertyConfig?.max || undefined
}

/** 处理范围变化 */
function handleRangeChange() {
  if (rangeStart.value && rangeEnd.value) {
    localValue.value = `${rangeStart.value},${rangeEnd.value}`
  } else {
    localValue.value = ''
  }
}

/** 处理日期变化 */
function handleDateChange(value: string) {
  localValue.value = value || ''
}

/** 处理数字变化 */
function handleNumberChange(value: number | undefined) {
  localValue.value = value?.toString() || ''
}

/** 回填已保存的范围值，包括异步加载的规则 */
watch(
  () => [props.modelValue, isRangeOperator.value] as const,
  ([value]) => {
    if (isRangeOperator.value) {
      const [start = '', end = ''] = (value || '').split(',')
      rangeStart.value = start
      rangeEnd.value = end
    }
  },
  { immediate: true }
)

/** 操作符变化后清空已输入的值（首次赋值除外） */
watch(
  () => props.operator,
  (_operator, oldOperator) => {
    if (oldOperator === undefined) {
      return
    }
    localValue.value = ''
    rangeStart.value = ''
    rangeEnd.value = ''
    dateValue.value = ''
    numberValue.value = undefined
  }
)
</script>

<template>
  <div class="w-full min-w-0">
    <!-- 布尔值选择 -->
    <el-select
      v-if="propertyType === IoTDataSpecsDataTypeEnum.BOOL"
      v-model="localValue"
      placeholder="请选择布尔值"
      class="w-full!"
    >
      <el-option label="真 (true)" value="true" />
      <el-option label="假 (false)" value="false" />
    </el-select>

    <!-- 枚举值选择 -->
    <el-select
      v-else-if="propertyType === IoTDataSpecsDataTypeEnum.ENUM && enumOptions.length > 0"
      v-model="localValue"
      placeholder="请选择枚举值"
      class="w-full!"
    >
      <el-option
        v-for="option in enumOptions"
        :key="option.value"
        :label="option.label"
        :value="option.value"
      />
    </el-select>

    <!-- 范围输入 (between 操作符) -->
    <div v-else-if="isRangeOperator" class="w-full! flex items-center gap-8px">
      <el-input
        v-model="rangeStart"
        :type="getInputType()"
        placeholder="最小值"
        @input="handleRangeChange"
        class="flex-1 min-w-0"
        style="width: auto !important"
      />
      <span class="text-12px text-[var(--el-text-color-secondary)] whitespace-nowrap">至</span>
      <el-input
        v-model="rangeEnd"
        :type="getInputType()"
        placeholder="最大值"
        @input="handleRangeChange"
        class="flex-1 min-w-0"
      />
    </div>

    <!-- 列表输入 (in 操作符) -->
    <div
      v-else-if="operator === IotRuleSceneTriggerConditionParameterOperatorEnum.IN.value"
      class="w-full!"
    >
      <el-input v-model="localValue" placeholder="请输入值列表，用逗号分隔" class="w-full!">
        <template #suffix>
          <el-tooltip content="多个值用逗号分隔，如：1,2,3" placement="top">
            <Icon
              icon="ep:question-filled"
              class="text-[var(--el-text-color-placeholder)] cursor-help"
            />
          </el-tooltip>
        </template>
      </el-input>
      <div v-if="listPreview.length > 0" class="mt-8px flex items-center gap-6px flex-wrap">
        <span class="text-12px text-[var(--el-text-color-secondary)]">解析结果：</span>
        <el-tag v-for="(item, index) in listPreview" :key="index" size="small" class="m-0">
          {{ item }}
        </el-tag>
      </div>
    </div>

    <!-- 日期时间输入 -->
    <el-date-picker
      v-else-if="propertyType === IoTDataSpecsDataTypeEnum.DATE"
      v-model="dateValue"
      type="datetime"
      placeholder="请选择日期时间"
      format="YYYY-MM-DD HH:mm:ss"
      value-format="YYYY-MM-DD HH:mm:ss"
      @change="handleDateChange"
      class="w-full!"
    />

    <!-- 数字输入 -->
    <el-input-number
      v-else-if="isNumericType()"
      v-model="numberValue"
      :precision="getPrecision()"
      :step="getStep()"
      :min="getMin()"
      :max="getMax()"
      placeholder="请输入数值"
      @change="handleNumberChange"
      class="w-full!"
    />

    <!-- 文本输入 -->
    <el-input
      v-else
      v-model="localValue"
      :type="getInputType()"
      :placeholder="getPlaceholder()"
      class="w-full!"
    >
      <template #suffix>
        <el-tooltip
          v-if="propertyConfig?.unit"
          :content="`单位：${propertyConfig.unit}`"
          placement="top"
        >
          <span class="text-12px text-[var(--el-text-color-secondary)] px-4px">
            {{ propertyConfig.unit }}
          </span>
        </el-tooltip>
      </template>
    </el-input>
  </div>
</template>
