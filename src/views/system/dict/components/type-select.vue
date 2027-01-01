<!-- 字典类型选择器：停用项置底且不可选 -->
<script lang="ts" setup>
import type { DictTypeSimpleRespVO } from '@/api/system/dict/type'

import { getSimpleDictTypeList } from '@/api/system/dict/type'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'SystemDictTypeSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    includeDisabled?: boolean // 停用的字典类型是否可选，用于查询
    placeholder?: string
    showType?: boolean // 是否在名称后展示字典类型标识，可搜索时也按标识匹配
  }>(),
  {
    includeDisabled: false,
    placeholder: '请选择字典类型',
    showType: false
  }
)
const modelValue = defineModel<string>() // 字典类型标识

const list = ref<DictTypeSimpleRespVO[]>([])
const options = computed(() =>
  props.includeDisabled
    ? list.value.map((item) => ({ ...item, disabled: false }))
    : buildStatusOptions(list.value)
)

/** 格式化选中值 */
function format(value?: string) {
  const type = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.type === type)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleDictTypeList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption
      v-for="item in options"
      :key="item.type"
      :label="showType ? `${item.name}（${item.type}）` : item.name"
      :value="item.type"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
