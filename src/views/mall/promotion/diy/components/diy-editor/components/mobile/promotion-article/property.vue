<script setup lang="ts">
import type { ArticleRespVO } from '@/api/mall/promotion/article'

import { useVModel } from '@vueuse/core'

import { getArticlePage } from '@/api/mall/promotion/article'

import { PromotionArticleProperty } from './config'
import ComponentContainerProperty from '../../component-container-property.vue'

// 营销文章属性面板
defineOptions({ name: 'PromotionArticleProperty' })

const props = defineProps<{ modelValue: PromotionArticleProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: PromotionArticleProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
const articles = ref<ArticleRespVO[]>([])

const loading = ref(false)
/** 查询文章列表 */
async function queryArticleList(title?: string) {
  loading.value = true
  try {
    const { list } = await getArticlePage({ title, pageSize: 10 })
    articles.value = list
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(queryArticleList)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <ElForm label-width="40px" :model="formData">
      <ElFormItem label="文章" prop="id">
        <ElSelect
          v-model="formData.id"
          placeholder="请选择文章"
          class="w-full"
          filterable
          remote
          :remote-method="queryArticleList"
          :loading="loading"
        >
          <ElOption
            v-for="article in articles"
            :key="article.id"
            :label="article.title"
            :value="article.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </ComponentContainerProperty>
</template>
