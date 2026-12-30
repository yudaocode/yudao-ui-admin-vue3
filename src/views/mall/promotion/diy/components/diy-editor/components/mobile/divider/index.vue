<!-- 分割线 -->
<script setup lang="ts">
import type { DividerProperty } from './config'

defineOptions({ name: 'Divider' })

defineProps<{ property: DividerProperty }>()
</script>

<template>
  <div
    class="flex items-center"
    :style="{
      height: property.height + 'px'
    }"
  >
    <div
      class="w-full"
      :style="{
        borderTopStyle: property.borderType,
        borderTopColor: property.lineColor,
        borderTopWidth: `${property.lineWidth}px`,
        margin: property.paddingType === 'none' ? '0' : '0px 16px'
      }"
    ></div>
  </div>
</template>
