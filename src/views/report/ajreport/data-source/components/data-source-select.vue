<!-- 数据源选择器：下拉只列开启、且类型可用的数据源，值为数据源编码；宽度由使用方通过 class 指定 -->
<script setup lang="ts">
import type { AjDataSourceRespVO } from '@/api/report/ajreport/data-source'
import { getSimpleDataSourceList } from '@/api/report/ajreport/data-source'

defineOptions({ name: 'ReportAjDataSourceSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: string
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: false,
    placeholder: '请选择数据源'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
  load: [list: AjDataSourceRespVO[]] // 下拉加载完成，回传精简列表（含 type），使用方不必重复请求
}>()

const list = ref<AjDataSourceRespVO[]>([]) // 数据源下拉（仅开启项）

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 加载数据源列表；已绑定的数据源被关闭时不在下拉中，选择框直接显示其编码 */
onMounted(async () => {
  list.value = await getSimpleDataSourceList()
  emit('load', list.value)
})
</script>

<template>
  <el-select
    v-model="selectValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    filterable
  >
    <el-option
      v-for="item in list"
      :key="item.code"
      :label="`${item.name}[${item.code}]`"
      :value="item.code"
    />
  </el-select>
</template>
