<!-- 公告栏 -->
<script setup lang="ts">
import type { NoticeBarProperty } from './config'

defineOptions({ name: 'NoticeBar' })

defineProps<{ property: NoticeBarProperty }>()
</script>

<template>
  <div
    class="flex items-center p-y-4px text-12px"
    :style="{ backgroundColor: property.backgroundColor, color: property.textColor }"
  >
    <ElImage :src="property.iconUrl" class="h-18px" />
    <ElDivider direction="vertical" />
    <ElCarousel height="24px" direction="vertical" :autoplay="true" class="flex-1 p-r-8px">
      <ElCarouselItem v-for="(item, index) in property.contents" :key="index">
        <div class="h-24px truncate leading-24px">{{ item.text }}</div>
      </ElCarouselItem>
    </ElCarousel>
    <Icon icon="ep:arrow-right" />
  </div>
</template>
