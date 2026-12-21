<!-- 系统岗位选择器 -->
<script lang="ts" setup>
import type { PostSimpleRespVO } from '@/api/system/post'

import { getSimplePostList } from '@/api/system/post'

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

const list = ref<PostSimpleRespVO[]>([])

/** 初始化 */
onMounted(async () => {
  list.value = await getSimplePostList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
