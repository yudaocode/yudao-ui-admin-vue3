<!-- 只读的 JSON 树：对象、数组可以折叠，展开层数由 expandDepth / expanded 控制 -->
<script lang="ts" setup>
import type { JsonViewerProps } from './types'

import JsonViewerNode from './json-viewer-node.vue'

defineOptions({ name: 'JsonViewer' })

const props = withDefaults(defineProps<JsonViewerProps>(), {
  expandDepth: 1,
  expanded: false,
  copyable: false,
  boxed: false
})

/** 解析 JSON 文本：超过 15 位的数字字面量（如较长的订单号）按原文保留为字符串，溢出的数字按非法处理 */
function parseJsonText(text: string) {
  const safeText = text.replace(
    /("(?:\\.|[^"\\])*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (match, quoted?: string, number?: string) => {
      if (quoted !== undefined || !number) {
        return match
      }
      if (!Number.isFinite(Number(number))) {
        throw new SyntaxError(`Bad number ${number}`)
      }
      return number.length > 15 ? `"${number}"` : number
    }
  )
  return JSON.parse(safeText)
}

const data = computed(() => {
  if (props.value === undefined) {
    return {}
  }
  if (typeof props.value !== 'string') {
    return props.value
  }
  try {
    return parseJsonText(props.value)
  } catch {
    return props.value
  }
}) // 字符串按 JSON 文本解析，不是 JSON 时原样展示；其它值原样展示（null、0、false 不回退成 {}），未传时展示 {}
</script>

<template>
  <div
    class="font-mono text-13px leading-22px break-all"
    :class="{
      'border border-solid border-[var(--el-border-color)] rounded-4px p-8px': props.boxed
    }"
  >
    <JsonViewerNode
      :value="data"
      :depth="0"
      :expand-depth="props.expanded ? Infinity : props.expandDepth"
      :copyable="props.copyable"
    />
  </div>
</template>
