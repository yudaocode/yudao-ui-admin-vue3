<script setup lang="ts">
import type {
  AiKnowledgeDocumentImageRespVO,
  AiKnowledgeDocumentRespVO
} from '@/api/ai1/knowledge/document'

import { getKnowledgeDocumentImageList } from '@/api/ai1/knowledge/document'
import { downloadFileFromUrl } from '@/utils/download'
import { openWindow } from '@/utils/window'

/** AI 知识库文档图片：按页定位、原图、来源、OCR 文本 */
defineOptions({ name: 'KnowledgeDocumentImages' })

const dialogVisible = ref(false)
const loading = ref(false)
const knowledgeDocument = ref<AiKnowledgeDocumentRespVO>()
const images = ref<AiKnowledgeDocumentImageRespVO[]>([])
const current = ref<AiKnowledgeDocumentImageRespVO>()
const router = useRouter()

const groups = computed(() => {
  const map = new Map<number, AiKnowledgeDocumentImageRespVO[]>()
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
}) // 按页码分组，页内按顺序

/** 统计：均由图片列表得出，「涉及页」只是有图片的页数，不是文档总页数 */
const stats = computed(() => [
  { label: '图片', value: images.value.length },
  {
    label: '涉及页',
    value: new Set(images.value.filter((item) => item.pageNo).map((item) => item.pageNo)).size
  },
  { label: '有 OCR 文本', value: images.value.filter((item) => item.ocrText).length }
])

/** 图片标题：图号 + 图题，都没有时用图片编号兜底 */
const getTitle = (item: AiKnowledgeDocumentImageRespVO) =>
  [item.figureNo, item.figureTitle].filter(Boolean).join(' ') || `图片 #${item.id}`

/** 打开弹窗 */
async function open(row: AiKnowledgeDocumentRespVO) {
  dialogVisible.value = true
  knowledgeDocument.value = row
  images.value = []
  current.value = undefined
  loading.value = true
  try {
    images.value = await getKnowledgeDocumentImageList(row.id)
    current.value = groups.value[0]?.list[0]
  } finally {
    loading.value = false
  }
}
defineExpose({ open })

/** 新窗口查看原图 */
function openOrigin() {
  if (!current.value) return
  openWindow(current.value.url, { target: '_blank' })
}

/** 跳转到关联分段 */
function handleChunk() {
  if (!current.value?.chunkId || !knowledgeDocument.value) return
  dialogVisible.value = false
  router.push({
    name: 'AiKnowledgeChunk',
    query: { documentId: knowledgeDocument.value.id, chunkId: current.value.chunkId }
  })
}

/** 下载原图 */
function downloadImage() {
  if (!current.value) return
  downloadFileFromUrl({ source: current.value.url })
}
</script>

<template>
  <Dialog
    :title="`文档图片 · ${knowledgeDocument?.name || ''}`"
    v-model="dialogVisible"
    width="min(960px, 94vw)"
  >
    <div v-loading="loading" class="min-h-360px">
      <el-empty v-if="!loading && !images.length" description="该文档没有提取到图片" />
      <div v-else-if="images.length" class="flex gap-16px lt-md:flex-col">
        <!-- 左侧：统计 + 按页选图 -->
        <div class="w-280px flex flex-shrink-0 flex-col lt-md:w-full">
          <div class="grid grid-cols-3 mb-12px gap-8px">
            <div
              v-for="item in stats"
              :key="item.label"
              class="rounded-4px bg-[var(--el-fill-color-light)] px-8px py-6px"
            >
              <div class="text-18px font-600 leading-24px">{{ item.value }}</div>
              <div class="whitespace-nowrap text-12px text-[var(--el-text-color-secondary)]">
                {{ item.label }}
              </div>
            </div>
          </div>
          <el-scrollbar max-height="500px" class="lt-md:max-h-220px">
            <div v-for="group in groups" :key="group.pageNo" class="mb-12px pr-8px">
              <div
                class="mb-6px flex justify-between text-12px font-600 text-[var(--el-text-color-secondary)]"
              >
                <span>{{ group.pageNo ? `第 ${group.pageNo} 页` : '未知页码' }}</span>
                <span>{{ group.list.length }} 张</span>
              </div>
              <div class="grid grid-cols-2 gap-8px lt-md:grid-cols-4 lt-sm:grid-cols-2">
                <div
                  v-for="item in group.list"
                  :key="item.id"
                  class="cursor-pointer overflow-hidden border rounded-4px border-solid"
                  :class="
                    current?.id === item.id
                      ? 'border-[var(--el-color-primary)] bg-[var(--el-color-primary-light-9)] shadow-[0_0_0_1px_var(--el-color-primary)]'
                      : 'border-[var(--el-border-color)] hover:border-[var(--el-color-primary-light-5)]'
                  "
                  @click="current = item"
                >
                  <div class="relative">
                    <el-image :src="item.url" fit="cover" class="block h-72px w-full" />
                    <el-tag
                      v-if="item.ocrText"
                      size="small"
                      type="success"
                      effect="dark"
                      class="absolute right-4px top-4px"
                    >
                      OCR
                    </el-tag>
                  </div>
                  <div class="truncate px-6px py-4px text-12px" :title="getTitle(item)">
                    {{ getTitle(item) }}
                  </div>
                </div>
              </div>
            </div>
          </el-scrollbar>
        </div>
        <!-- 右侧：原图、来源与 OCR -->
        <div v-if="current" class="images-detail min-w-0 flex-1">
          <div class="mb-8px flex items-start justify-between gap-12px">
            <div class="min-w-0">
              <span class="break-words text-15px font-600">{{ getTitle(current) }}</span>
              <el-tag
                size="small"
                class="ml-8px"
                :type="current.ocrText ? 'success' : 'info'"
                disable-transitions
              >
                {{ current.ocrText ? '有 OCR 文本' : '无 OCR 文本' }}
              </el-tag>
            </div>
            <div class="flex-shrink-0 whitespace-nowrap">
              <el-button link type="primary" @click="openOrigin">查看原图</el-button>
              <el-button link type="primary" @click="downloadImage">下载</el-button>
            </div>
          </div>
          <div class="rounded-4px bg-[var(--el-fill-color-light)] p-8px">
            <el-image
              :src="current.url"
              :preview-src-list="[current.url]"
              preview-teleported
              fit="contain"
              class="block h-300px w-full lt-md:h-220px"
            />
          </div>
          <el-descriptions :column="2" border size="small" class="mt-12px">
            <el-descriptions-item label="来源页">
              {{ current.pageNo ?? '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="页内顺序">
              {{ current.sort ?? '-' }}
            </el-descriptions-item>
            <el-descriptions-item v-if="current.sectionTitle" label="章节" :span="2">
              {{ current.sectionTitle }}
            </el-descriptions-item>
            <el-descriptions-item v-if="current.chunkId" label="关联分段" :span="2">
              <el-button link type="primary" @click="handleChunk">#{{ current.chunkId }}</el-button>
            </el-descriptions-item>
            <el-descriptions-item v-if="current.caption" label="图注" :span="2">
              <div class="whitespace-pre-wrap break-words">{{ current.caption }}</div>
            </el-descriptions-item>
          </el-descriptions>
          <template v-if="current.ocrText">
            <div class="mb-4px mt-12px text-13px font-600">OCR 文本</div>
            <div
              class="max-h-180px overflow-y-auto whitespace-pre-wrap break-words rounded-4px bg-[var(--el-fill-color-light)] px-12px py-8px text-13px leading-22px"
            >
              {{ current.ocrText }}
            </div>
          </template>
        </div>
      </div>
    </div>
  </Dialog>
</template>

<style lang="scss" scoped>
/* 「来源页」「页内顺序」等标签不换行 */
.images-detail :deep(.el-descriptions__label) {
  width: 88px;
  white-space: nowrap;
}
</style>
