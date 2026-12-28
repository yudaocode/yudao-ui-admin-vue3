<!-- AI 知识库文档预览：原文、Markdown 和解析摘要 -->
<script setup lang="ts">
import type { AiKnowledgeDocumentPreviewRespVO } from '@/api/ai/knowledge/document'

import {
  DICT_TYPE,
  AiKnowledgeDocumentPreviewTypeEnum,
  KnowledgeParseEngineEnum
} from '@/utils/constants'
import { previewKnowledgeDocument } from '@/api/ai/knowledge/document'
import { downloadFileFromUrl } from '@/utils/download'

defineOptions({ name: 'KnowledgeDocumentPreview' })

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref<string>(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL)
const docId = ref<number>()
const doc = ref<AiKnowledgeDocumentPreviewRespVO>()
const original = ref<AiKnowledgeDocumentPreviewRespVO>()
const markdown = ref<AiKnowledgeDocumentPreviewRespVO>()
const summaryResp = ref<AiKnowledgeDocumentPreviewRespVO>()
const summary = computed(() => summaryResp.value?.summary)

const originType = computed(() => {
  const ext = (doc.value?.fileType || doc.value?.name?.split('.').pop() || '').toLowerCase()
  if (ext === 'pdf') {
    return 'pdf'
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) {
    return 'image'
  }
  return 'text'
})

/** 按页签加载对应内容 */
async function loadTab(type: any) {
  if (!docId.value) {
    return
  }
  const cache = {
    [AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL]: original,
    [AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN]: markdown,
    [AiKnowledgeDocumentPreviewTypeEnum.SUMMARY]: summaryResp
  }[type as string]
  if (!cache || cache.value) {
    return
  }
  loading.value = true
  try {
    cache.value = await previewKnowledgeDocument(docId.value, type)
    doc.value = doc.value || cache.value
  } finally {
    loading.value = false
  }
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  docId.value = id
  activeTab.value = AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL
  doc.value = undefined
  original.value = undefined
  markdown.value = undefined
  summaryResp.value = undefined
  await loadTab(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL)
}

/** 下载原文 */
function download() {
  if (!doc.value?.url) {
    return
  }
  downloadFileFromUrl({ source: doc.value.url, fileName: doc.value.name })
}

/** 供父组件打开预览弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="`文档预览 · ${doc?.name || ''}`" v-model="dialogVisible" width="900px">
    <ElTabs v-model="activeTab" v-loading="loading" @tab-change="loadTab">
      <ElTabPane label="原文" :name="AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL">
        <div class="min-h-300px">
          <iframe
            v-if="originType === 'pdf'"
            :src="doc?.url"
            class="h-560px w-full border-0"
          ></iframe>
          <ElImage
            v-else-if="originType === 'image'"
            :src="doc?.url"
            fit="contain"
            class="max-h-560px w-full"
          />
          <template v-else-if="original?.content">
            <ElAlert
              type="info"
              :closable="false"
              show-icon
              class="mb-8px"
              title="该类型在线展示解析后的纯文本，需要查看原文件请下载"
            />
            <pre class="max-h-560px overflow-auto whitespace-pre-wrap">{{ original.content }}</pre>
          </template>
          <ElEmpty v-else description="暂无可展示的原文，请下载原文件" />
        </div>
        <div class="mt-8px text-right">
          <ElButton link type="primary" @click="download">下载原文</ElButton>
        </div>
      </ElTabPane>
      <ElTabPane label="Markdown" :name="AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN">
        <template v-if="markdown?.mdContent">
          <ElAlert
            v-if="markdown.mdSource === 'ORIGINAL'"
            type="info"
            :closable="false"
            show-icon
            class="mb-8px"
            title="Markdown 源文件原文（Tika 读取），不是 Docling 转换结果"
          />
          <MarkdownView :content="markdown.mdContent" />
        </template>
        <ElEmpty v-else :description="markdown?.mdEmptyReason || '解析器未产出 Markdown'" />
      </ElTabPane>
      <ElTabPane label="解析摘要" :name="AiKnowledgeDocumentPreviewTypeEnum.SUMMARY">
        <ElDescriptions v-if="summary" :column="2" border>
          <ElDescriptionsItem label="页数">{{ summary.pageCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="结构元素">{{ summary.elementCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="表格">{{ summary.tableCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="图片">{{ summary.imageCount ?? 0 }}</ElDescriptionsItem>
          <ElDescriptionsItem label="分段数">{{ summary.chunkCount }}</ElDescriptionsItem>
          <ElDescriptionsItem label="字符数">{{ summary.contentLength }}</ElDescriptionsItem>
          <ElDescriptionsItem label="Token 数">{{ summary.tokens }}</ElDescriptionsItem>
          <ElDescriptionsItem>
            <template #label>
              <Tooltip
                title="解析引擎"
                message="Tika 直接读取文档正文，无需独立服务，PDF 内图片可由 PDFBox 提取；Docling 为独立解析服务，可配置扫描页 OCR 与表格结构识别"
              />
            </template>
            <ElTag v-if="summary.parseSnapshot?.engine === KnowledgeParseEngineEnum.BUILTIN">
              Tika
            </ElTag>
            <DictTag
              v-else
              :type="DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE"
              :value="summary.parseSnapshot?.engine"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="解析快照" :span="2">
            <pre class="m-0 whitespace-pre-wrap break-all text-12px">{{
              JSON.stringify(summary.parseSnapshot || {}, null, 2)
            }}</pre>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="引擎信息" :span="2">
            <pre class="m-0 whitespace-pre-wrap break-all text-12px">{{
              JSON.stringify(summary.engineMetadata || {}, null, 2)
            }}</pre>
          </ElDescriptionsItem>
          <ElDescriptionsItem v-if="summary.splitter" label="实际切分器" :span="2">
            {{ summary.splitter }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElEmpty v-else description="暂无解析摘要" />
      </ElTabPane>
    </ElTabs>
  </Dialog>
</template>
