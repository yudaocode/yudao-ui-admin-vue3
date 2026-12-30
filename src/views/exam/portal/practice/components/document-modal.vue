<!-- 题库参考资料弹窗：检索当前题库启用的参考资料，用于刷题题库卡片、刷题页 -->
<script lang="ts" setup>
import type { ExamPortalPracticeDocumentRespVO } from '@/api/exam/portal/practice'

import { useDebounceFn } from '@vueuse/core'

import { getPortalPracticeDocumentList } from '@/api/exam/portal/practice'
import { downloadFileFromUrl } from '@/utils/download'
import { getFileNameFromUrl } from '@/utils/file'
import { ExamDocumentHighlight } from '@/views/exam/document/components'

defineOptions({ name: 'ExamPortalPracticeDocumentModal' })

const dialogVisible = ref(false)
const loading = ref(false)
const bankId = ref<number>() // 题库编号
const keyword = ref('')
const list = ref<ExamPortalPracticeDocumentRespVO[]>([])
const listKeyword = ref('') // 当前列表使用的关键词，用于高亮
const expandedIds = ref<number[]>([]) // 已展开正文的资料编号
let requestNo = 0 // 查询的序号，只使用最后一次的结果

/** 查询列表 */
async function getList() {
  if (!bankId.value) {
    return
  }
  const currentNo = ++requestNo
  const currentKeyword = keyword.value.trim()
  loading.value = true
  try {
    const data = await getPortalPracticeDocumentList(bankId.value, currentKeyword || undefined)
    // 等待期间已修改关键词或切换题库
    if (currentNo !== requestNo) {
      return
    }
    list.value = data
    listKeyword.value = currentKeyword
  } finally {
    if (currentNo === requestNo) {
      loading.value = false
    }
  }
}

const handleSearch = useDebounceFn(getList, 300) // 输入关键词后即时检索

/** 展开、收起正文 */
function handleToggle(id: number) {
  expandedIds.value = expandedIds.value.includes(id)
    ? expandedIds.value.filter((item) => item !== id)
    : [...expandedIds.value, id]
}

/** 打开弹窗 */
async function open(id: number) {
  bankId.value = id
  keyword.value = ''
  list.value = []
  expandedIds.value = []
  dialogVisible.value = true
  await getList()
}

/** 供父组件打开参考资料弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="参考资料" width="800">
    <ElInput
      v-model="keyword"
      clearable
      maxlength="100"
      placeholder="请输入标题或正文关键词"
      @input="handleSearch"
    >
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </ElInput>
    <ElScrollbar v-loading="loading" class="mt-12px" max-height="60vh">
      <div class="min-h-200px pr-12px">
        <ElEmpty
          v-if="!loading && list.length === 0"
          :description="listKeyword ? '没有匹配的参考资料' : '暂无参考资料'"
        />
        <div
          v-for="item in list"
          :key="item.id"
          class="border-0 border-b border-solid border-[var(--el-border-color-lighter)] py-12px"
        >
          <div class="flex items-start gap-12px">
            <div class="min-w-0 flex-1 break-words font-bold">
              <ExamDocumentHighlight :keyword="listKeyword" :text="item.title" />
            </div>
            <ElButton v-if="item.content" link type="primary" @click="handleToggle(item.id)">
              {{ expandedIds.includes(item.id) ? '收起正文' : '展开正文' }}
            </ElButton>
          </div>
          <!-- 完整正文 -->
          <div
            v-if="expandedIds.includes(item.id)"
            class="mt-8px whitespace-pre-wrap break-words leading-24px"
          >
            <ExamDocumentHighlight :keyword="listKeyword" :text="item.content" />
          </div>
          <!-- 命中片段；没有关键词或只命中标题时，展示摘要 -->
          <div
            v-else
            class="mt-8px break-words text-13px leading-22px text-[var(--el-text-color-secondary)]"
          >
            <template v-if="item.snippets?.length">
              <div v-for="(snippet, index) in item.snippets" :key="index">
                <ExamDocumentHighlight :keyword="listKeyword" :text="snippet" />
              </div>
            </template>
            <template v-else>{{ item.summary }}</template>
          </div>
          <ElButton
            v-if="item.fileUrl"
            class="mt-8px max-w-full"
            link
            type="primary"
            @click="downloadFileFromUrl({ source: item.fileUrl, fileName: item.fileName })"
          >
            <Icon class="mr-5px" icon="ep:download" />
            {{ item.fileName || getFileNameFromUrl(item.fileUrl) }}
          </ElButton>
        </div>
      </div>
    </ElScrollbar>
  </Dialog>
</template>
