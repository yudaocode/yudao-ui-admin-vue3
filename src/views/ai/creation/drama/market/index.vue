<!-- AI 短剧：短剧市场，独立隐藏路由；经浏览器后退或侧边菜单返回 -->
<template>
  <ContentWrap>
    <PublicList ref="publicListRef" />
  </ContentWrap>
</template>

<script setup lang="ts">
import PublicList from '../project/components/PublicList.vue'

/** AI 短剧：短剧市场，展示管理员公开的成片 */
defineOptions({ name: 'AiDramaMarket' })

const publicListRef = ref() // 公开成片

/** 初始化 **/
onMounted(() => {
  publicListRef.value.getList()
})
</script>
