<!-- 数据字典 Select 选择器 -->
<script lang="ts" setup>
import type { DictSelectProps } from '../types'

import { getBoolDictOptions, getIntDictOptions, getStringDictOptions } from '@/utils/dict'

defineOptions({ name: 'DictSelect' })

const attrs = useAttrs()

const props = withDefaults(defineProps<DictSelectProps>(), {
  valueType: 'str',
  selectType: 'select'
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
}>()

const selectedValue = ref<any>()

watch(
  () => props.modelValue,
  (newValue) => {
    selectedValue.value = newValue
  },
  { immediate: true }
)

const getDictOptions = computed(() => {
  switch (props.valueType) {
    case 'str':
      return getStringDictOptions(props.dictType)
    case 'int':
      return getIntDictOptions(props.dictType)
    case 'bool':
      return getBoolDictOptions(props.dictType)
    default:
      return []
  }
}) // 按 valueType 取字典选项

/** 同步 v-model */
const handleChange = (value: any) => {
  emit('update:modelValue', value)
}
</script>

<template>
  <el-select
    v-if="selectType === 'select'"
    v-model="selectedValue"
    class="w-1/1"
    v-bind="attrs"
    @change="handleChange"
  >
    <el-option
      v-for="(dict, index) in getDictOptions"
      :key="index"
      :label="dict.label"
      :value="dict.value"
    />
  </el-select>
  <el-radio-group
    v-if="selectType === 'radio'"
    v-model="selectedValue"
    class="w-1/1"
    v-bind="attrs"
    @change="handleChange"
  >
    <el-radio v-for="(dict, index) in getDictOptions" :key="index" :value="dict.value">
      {{ dict.label }}
    </el-radio>
  </el-radio-group>
  <el-checkbox-group
    v-if="selectType === 'checkbox'"
    v-model="selectedValue"
    class="w-1/1"
    v-bind="attrs"
    @change="handleChange"
  >
    <el-checkbox
      v-for="(dict, index) in getDictOptions"
      :key="index"
      :label="dict.label"
      :value="dict.value"
    />
  </el-checkbox-group>
</template>
