<!-- 属性文本框：输入只改本地草稿，失焦、回车或清空（change）时才提交；外部值变化（切换选中、撤销）时同步草稿。
     只绑 :model-value 的 el-input 会在每次输入后被重置回原值，改不动 -->
<script lang="ts" setup>
defineOptions({ name: 'PrintDraftInput', inheritAttrs: false })

const props = defineProps<{ value?: string | number | null }>()
const emit = defineEmits<{ change: [value: string] }>()

/** 转成文本：null、undefined 为空串 */
function toText(value: unknown) {
  return value === undefined || value === null ? '' : String(value)
}

const draft = ref(toText(props.value))
watch(
  () => props.value,
  (value) => (draft.value = toText(value))
)
</script>

<template>
  <el-input v-model="draft" v-bind="$attrs" @change="(text) => emit('change', text)" />
</template>
