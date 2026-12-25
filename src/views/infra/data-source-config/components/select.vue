<!-- 数据源配置选择器 -->
<script lang="ts" setup>
import type { DataSourceConfigRespVO } from '@/api/infra/data-source-config'

import { getDataSourceConfigList } from '@/api/infra/data-source-config'

defineOptions({ name: 'DataSourceConfigSelect' })

const props = defineProps<{
  options?: DataSourceConfigRespVO[] // 父级已加载的数据源列表，传入后（含空数组）不再自查
}>()

const modelValue = defineModel<number>() // 数据源配置编号

const loadedList = ref<DataSourceConfigRespVO[]>([]) // 未传 options 时自查的数据源列表
const list = computed(() => props.options ?? loadedList.value)

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options !== undefined) {
    return
  }
  loadedList.value = await getDataSourceConfigList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择数据源">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </ElSelect>
</template>
