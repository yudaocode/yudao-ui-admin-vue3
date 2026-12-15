<script setup lang="ts">
import { PromotionArticleProperty } from './config'
import { useVModel } from '@vueuse/core'
import type { ArticleRespVO } from '@/api/mall/promotion/article'
import { getArticlePage } from '@/api/mall/promotion/article'
import ComponentContainerProperty from '../../component-container-property.vue'

// 营销文章属性面板
defineOptions({ name: 'PromotionArticleProperty' })

const props = defineProps<{ modelValue: PromotionArticleProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: PromotionArticleProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
const articles = ref<ArticleRespVO[]>([])

const loading = ref(false)
// 查询文章列表
const queryArticleList = async (title?: string) => {
  loading.value = true
  try {
    const { list } = await getArticlePage({ title, pageSize: 10 })
    articles.value = list
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(() => {
  queryArticleList()
})
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <el-form label-width="40px" :model="formData">
      <el-form-item label="文章" prop="id">
        <el-select
          v-model="formData.id"
          placeholder="请选择文章"
          class="w-full"
          filterable
          remote
          :remote-method="queryArticleList"
          :loading="loading"
        >
          <el-option
            v-for="article in articles"
            :key="article.id"
            :label="article.title"
            :value="article.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
  </ComponentContainerProperty>
</template>
