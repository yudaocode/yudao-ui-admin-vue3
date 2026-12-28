<!-- 系统岗位选择器 -->
<script lang="ts" setup>
import type { PostSimpleRespVO } from '@/api/system/post'

import { getSimplePostList } from '@/api/system/post'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'PostSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  {
    placeholder: '请选择岗位'
  }
)
const modelValue = defineModel<number | number[]>() // 多选时是岗位编号数组

const list = ref<(PostSimpleRespVO & { disabled: boolean })[]>([])

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  list.value = buildStatusOptions(await getSimplePostList())
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
