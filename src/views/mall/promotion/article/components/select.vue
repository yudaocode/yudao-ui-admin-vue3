<!-- 营销文章选择器：按标题远程搜索 -->
<script lang="ts" setup>
import type { ArticleRespVO } from '@/api/mall/promotion/article'

import { getArticlePage } from '@/api/mall/promotion/article'

defineOptions({ name: 'PromotionArticleSelect' })

const modelValue = defineModel<number>() // 营销文章编号

const loading = ref(false)
const list = ref<ArticleRespVO[]>([]) // 当前关键字匹配的文章

/** 按标题查询文章，只取前 10 条 */
async function getArticleList(title?: string) {
  loading.value = true
  try {
    const data = await getArticlePage({ title, pageSize: 10 })
    list.value = data.list
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.title ?? ''
}

/** 初始化 */
onMounted(getArticleList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :loading="loading"
    :remote-method="getArticleList"
    filterable
    placeholder="请选择文章"
    remote
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.title" :value="item.id" />
  </ElSelect>
</template>
