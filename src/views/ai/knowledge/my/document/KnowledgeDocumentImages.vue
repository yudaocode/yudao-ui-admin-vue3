<template>
  <Dialog
    :title="`文档图片 · ${knowledgeDocument?.name || ''}`"
    v-model="dialogVisible"
    width="900px"
  >
    <div v-loading="loading" class="flex min-h-360px">
      <!-- 左侧：按页分组 -->
      <div
        class="w-260px flex-shrink-0 overflow-y-auto border-r border-solid border-[var(--el-border-color)] pr-8px"
        style="max-height: 520px"
      >
        <el-empty v-if="!loading && !images.length" description="该文档没有提取到图片" />
        <div v-for="group in groups" :key="group.pageNo" class="mb-12px">
          <div class="mb-4px text-12px font-600 text-[var(--el-text-color-secondary)]">
            {{ group.pageNo ? `第 ${group.pageNo} 页` : '未知页码' }}
          </div>
          <div class="flex flex-wrap gap-6px">
            <el-image
              v-for="item in group.list"
              :key="item.id"
              :src="item.url"
              fit="cover"
              class="h-60px w-60px cursor-pointer rounded-4px border-2 border-solid"
              :class="
                current?.id === item.id ? 'border-[var(--el-color-primary)]' : 'border-transparent'
              "
              @click="current = item"
            />
          </div>
        </div>
      </div>
      <!-- 右侧：原图与来源 -->
      <div v-if="current" class="min-w-0 flex-1 pl-16px">
        <el-image
          :src="current.url"
          :preview-src-list="[current.url]"
          fit="contain"
          class="max-h-320px w-full"
        />
        <el-descriptions :column="2" border class="mt-12px">
          <el-descriptions-item label="来源页">
            {{ current.pageNo ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="页内顺序">{{ current.sort ?? '-' }}</el-descriptions-item>
          <el-descriptions-item v-if="current.figureNo || current.figureTitle" label="图号／图题">
            {{ [current.figureNo, current.figureTitle].filter(Boolean).join(' ') }}
          </el-descriptions-item>
          <el-descriptions-item v-if="current.sectionTitle" label="章节">
            {{ current.sectionTitle }}
          </el-descriptions-item>
          <el-descriptions-item v-if="current.caption" label="图注" :span="2">
            {{ current.caption }}
          </el-descriptions-item>
          <el-descriptions-item v-if="current.ocrText" label="OCR 文本" :span="2">
            <div class="whitespace-pre-wrap break-all">{{ current.ocrText }}</div>
          </el-descriptions-item>
        </el-descriptions>
        <div class="mt-8px text-right">
          <el-button link type="primary" @click="openOrigin">查看原图</el-button>
          <el-button link type="primary" @click="downloadImage">下载</el-button>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<script setup lang="ts">
import {
  KnowledgeDocumentApi,
  KnowledgeDocumentImageVO,
  KnowledgeDocumentVO
} from '@/api/ai/knowledge/document'

/** AI 知识库文档图片：按页定位、原图、来源、OCR 文本 */
defineOptions({ name: 'KnowledgeDocumentImages' })

const dialogVisible = ref(false)
const loading = ref(false)
const knowledgeDocument = ref<KnowledgeDocumentVO>()
const images = ref<KnowledgeDocumentImageVO[]>([])
const current = ref<KnowledgeDocumentImageVO>()

/** 按页码分组，页内按顺序 */
const groups = computed(() => {
  const map = new Map<number, KnowledgeDocumentImageVO[]>()
  images.value.forEach((item) => {
    const key = item.pageNo ?? 0
    map.set(key, [...(map.get(key) || []), item])
  })
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([pageNo, list]) => ({
      pageNo,
      list: list.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    }))
})

/** 打开弹窗 */
const open = async (row: KnowledgeDocumentVO) => {
  dialogVisible.value = true
  knowledgeDocument.value = row
  images.value = []
  current.value = undefined
  loading.value = true
  try {
    images.value = await KnowledgeDocumentApi.getKnowledgeDocumentImageList(row.id)
    current.value = groups.value[0]?.list[0]
  } finally {
    loading.value = false
  }
}
defineExpose({ open })

//  TODO @AI：看看是不是有替代方法噢。
const openOrigin = () => current.value && window.open(current.value.url, '_blank')
const downloadImage = () => {
  if (!current.value) return
  const link = document.createElement('a')
  link.href = current.value.url
  link.download = ''
  link.target = '_blank'
  link.click()
}
</script>
