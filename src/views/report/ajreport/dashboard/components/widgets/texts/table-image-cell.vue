<!--
  表格组件 widgetTable 图片列的单元格：值按可信地址规则（见 imageUrl.ts）显示为图片，在单元格内等比缩放。
  空值显示「-」；地址不可信、加载失败分别显示文字，悬浮显示原值。地址变化（翻页、刷新）后重新加载
-->
<script lang="ts" setup>
import { isEmptyImageValue, toTrustedImageUrl } from './image-url'

defineOptions({ name: 'TableImageCell' })

const props = defineProps({
  value: {
    type: null,
    default: undefined
  },
  // 列名，作为图片的替代文字
  alt: {
    type: String,
    default: ''
  }
})

const STATE_TEXT = { empty: '-', invalid: '图片地址无效', failed: '图片加载失败' }

const failed = ref(false) // 当前地址加载失败
const src = computed(() => toTrustedImageUrl(props.value))
const state = computed(() => {
  if (isEmptyImageValue(props.value)) return 'empty'
  if (!src.value) return 'invalid'
  return failed.value ? 'failed' : 'image'
})
const title = computed(() => (isEmptyImageValue(props.value) ? undefined : String(props.value)))

watch(src, () => {
  failed.value = false
})
</script>

<template>
  <span v-if="state !== 'image'" class="truncate opacity-60" :title="title">
    {{ STATE_TEXT[state] }}
  </span>
  <img
    v-else
    class="block max-h-full max-w-full object-contain"
    :src="src"
    :alt="alt"
    :title="title"
    loading="lazy"
    @error="failed = true"
  />
</template>
