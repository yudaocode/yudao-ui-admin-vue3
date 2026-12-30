<!-- 弹窗广告 -->
<script setup lang="ts">
import type { PopoverProperty } from './config'

defineOptions({ name: 'Popover' })
// 定义属性
defineProps<{ property: PopoverProperty }>()

const activeIndex = ref(0)

/** 处理选中 */
function handleActive(index: number) {
  activeIndex.value = index
}
</script>

<template>
  <div
    v-for="(item, index) in property.list"
    :key="index"
    class="absolute bottom-50% right-50% h-454px w-292px border-1px border-gray border-rounded-4px border-solid bg-white p-1px"
    :style="{
      zIndex: 100 + index + (activeIndex === index ? 100 : 0),
      marginRight: `${-146 - index * 20}px`,
      marginBottom: `${-227 - index * 20}px`
    }"
    @click="handleActive(index)"
  >
    <ElImage :src="item.imgUrl" fit="contain" class="h-full w-full">
      <template #error>
        <div class="h-full w-full flex items-center justify-center">
          <Icon icon="ep:picture" />
        </div>
      </template>
    </ElImage>
    <div class="absolute right-1 top-1 text-12px">{{ index + 1 }}</div>
  </div>
</template>
