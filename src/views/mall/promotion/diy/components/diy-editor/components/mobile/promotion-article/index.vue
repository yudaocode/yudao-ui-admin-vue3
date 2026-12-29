<!-- 营销文章 -->
<script setup lang="ts">
import type { ArticleRespVO } from '@/api/mall/promotion/article'

import type { PromotionArticleProperty } from './config'
import { getArticle } from '@/api/mall/promotion/article'

defineOptions({ name: 'PromotionArticle' })
const props = defineProps<{ property: PromotionArticleProperty }>()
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

<template>
  <div class="min-h-30px" v-html="article?.content"></div>
</template>
