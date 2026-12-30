<!-- 关键词高亮：按关键词拆分成纯文本渲染，不解析 HTML -->
<script lang="ts" setup>
defineOptions({ name: 'ExamDocumentHighlight' })

const props = defineProps<{
  keyword?: string // 关键词；为空时原样展示
  text?: string // 文本
}>()

const parts = computed(() => {
  const text = props.text ?? ''
  const keyword = props.keyword?.trim()
  if (!keyword) {
    return [text]
  }
  const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.split(new RegExp(`(${escapedKeyword})`, 'gi'))
}) // 拆分后的文本；奇数位为命中的关键词
</script>

<template>
  <span>
    <template v-for="(part, index) in parts" :key="index">
      <mark v-if="index % 2 === 1">{{ part }}</mark>
      <template v-else>{{ part }}</template>
    </template>
  </span>
</template>
