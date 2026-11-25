<!-- AI 绘图：图片市场，独立隐藏路由；经浏览器后退或侧边菜单返回 -->
<template>
  <div
    class="h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding))] overflow-hidden"
  >
    <ImageWorks scope="public" class="h-full" />
  </div>
</template>

<script setup lang="ts">
import ImageWorks from '../index/components/ImageWorks.vue'

/** AI 绘图：图片市场，展示管理员公开的作品 */
defineOptions({ name: 'AiImageMarket' })
</script>
