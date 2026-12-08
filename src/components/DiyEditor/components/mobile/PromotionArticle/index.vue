<template>
  <div class="min-h-30px" v-html="article?.content"></div>
</template>
<script setup lang="ts">
import { PromotionArticleProperty } from './config'
import type { ArticleRespVO } from '@/api/mall/promotion/article'
import { getArticle } from '@/api/mall/promotion/article'

/** 营销文章 */
defineOptions({ name: 'PromotionArticle' })
// 定义属性
const props = defineProps<{ property: PromotionArticleProperty }>()
// 商品列表
const article = ref<ArticleRespVO>()
watch(
  () => props.property.id,
  async () => {
    if (props.property.id) {
      article.value = await getArticle(props.property.id)
    }
  },
  {
    immediate: true
  }
)
</script>

<style scoped lang="scss"></style>
