<script setup lang="ts">
import type { AiKnowledgeDocumentRespVO } from '@/api/ai1/knowledge/document'

import {
  DICT_TYPE,
  KnowledgeDocumentProcessStatusEnum,
  KnowledgeImportResultEnum
} from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { getKnowledgeDocument, getKnowledgeDocumentProcessList } from '@/api/ai1/knowledge/document'
import { KnowledgeImportResultOptions } from '@/views/ai1/utils'

const props = defineProps({
  modelValue: {
    type: Object,
    required: true
  }
})

const parent = inject('parent') as any
const documents = ref<AiKnowledgeDocumentRespVO[]>([]) // 实际导入的文档及其处理结果
let pollingTimer: ReturnType<typeof setTimeout> | undefined

const skippedItems = computed(
  () =>
    ((props.modelValue as any).importItems || []).filter(
      (item: any) =>
        item.result === KnowledgeImportResultEnum.SKIP ||
        item.result === KnowledgeImportResultEnum.CONFLICT
    ) as { name: string; result: number; message: string }[]
) // 没有被导入的文件：跳过、不导入

/** 判断文件处理是否结束（完成或失败） */
const isFinished = (doc: AiKnowledgeDocumentRespVO) =>
  [KnowledgeDocumentProcessStatusEnum.SUCCESS, KnowledgeDocumentProcessStatusEnum.FAIL].includes(
    doc.processStatus as number
  )

const allProcessComplete = computed(() => documents.value.every((doc) => isFinished(doc)))

/** 完成按钮点击事件处理 */
function handleComplete() {
  if (parent?.exposed?.handleBack) {
    parent.exposed.handleBack()
  }
}

/** 轮询文档处理进度 */
async function pollProcess() {
  const ids = documents.value.map((doc) => doc.id)
  try {
    const result = await getKnowledgeDocumentProcessList(ids)
    documents.value = documents.value.map((doc) => {
      const info = result.find((item) => item.id === doc.id)
      return info ? { ...doc, ...info } : doc
    })
    if (!allProcessComplete.value) {
      pollingTimer = setTimeout(pollProcess, 3000)
    }
  } catch (error) {
    console.error('获取处理进度失败:', error)
    pollingTimer = setTimeout(pollProcess, 5000)
  }
}

/** 初始化 */
onMounted(async () => {
  const ids = ((props.modelValue as any).documentIds || []) as number[]
  if (!ids.length) {
    return
  }
  documents.value = await Promise.all(ids.map((id) => getKnowledgeDocument(id)))
  if (!allProcessComplete.value) {
    pollingTimer = setTimeout(pollProcess, 2000)
  }
})

/** 卸载 */
onBeforeUnmount(() => {
  clearTimeout(pollingTimer)
})
</script>

<template>
  <div>
    <div v-if="!documents.length" class="py-20px text-center text-gray-400">
      没有新增文档：重复文件已按知识库的冲突动作处理。
    </div>
    <!-- 未导入的文件（跳过、不导入） -->
    <div v-for="item in skippedItems" :key="item.name" class="mt-8px text-13px text-gray-500">
      <el-tag
        size="small"
        :type="KnowledgeImportResultOptions[item.result]?.type as any"
        class="mr-8px"
      >
        {{ KnowledgeImportResultOptions[item.result]?.label }}
      </el-tag>
      {{ item.name }}：{{ item.message }}
    </div>
    <!-- 文件处理结果 -->
    <div class="mt-15px grid grid-cols-1 gap-2">
      <div
        v-for="doc in documents"
        :key="doc.id"
        class="flex items-center rounded-sm border-l-4 border-l-[#409eff] px-12px py-6px shadow-sm transition-all duration-300 hover:bg-[#ecf5ff]"
      >
        <div class="mr-10px flex min-w-[200px] items-center">
          <Icon icon="ep:document" class="mr-8px text-[#409eff]" />
          <span class="break-all text-[13px] text-[#303133]">{{ doc.name }}</span>
        </div>
        <div class="flex-1">
          <DictTag :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS" :value="doc.processStatus!" />
          <span
            v-if="doc.processErrorMessage"
            class="ml-8px text-12px text-[var(--el-color-danger)]"
          >
            {{ doc.processErrorMessage }}
          </span>
        </div>
        <div class="ml-10px text-[13px] text-[#606266]">
          分段 {{ doc.chunkCount }} · 图片 {{ doc.imageCount ?? 0 }} ·
          {{ getDictLabel(DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY, doc.chunkStrategy) }} · Token 上限
          {{ doc.chunkMaxTokens }}
        </div>
      </div>
    </div>

    <!-- 底部完成按钮 -->
    <div class="mt-20px flex justify-end">
      <el-button
        :type="allProcessComplete ? 'success' : 'primary'"
        :disabled="documents.length > 0 && !allProcessComplete"
        @click="handleComplete"
      >
        完成
      </el-button>
    </div>
  </div>
</template>
