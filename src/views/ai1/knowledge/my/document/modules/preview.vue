<template>
  <Dialog :title="`文档预览 · ${doc?.name || ''}`" v-model="dialogVisible" width="900px">
    <el-tabs v-model="activeTab" v-loading="loading" @tab-change="loadTab">
      <el-tab-pane label="原文" :name="AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL">
        <div class="min-h-300px">
          <iframe
            v-if="originType === 'pdf'"
            :src="doc?.url"
            class="h-560px w-full border-0"
          ></iframe>
          <el-image
            v-else-if="originType === 'image'"
            :src="doc?.url"
            fit="contain"
            class="max-h-560px w-full"
          />
          <template v-else-if="original?.content">
            <el-alert
              type="info"
              :closable="false"
              show-icon
              class="mb-8px"
              title="该类型在线展示解析后的纯文本，需要查看原文件请下载"
            />
            <pre class="max-h-560px overflow-auto whitespace-pre-wrap">{{ original.content }}</pre>
          </template>
          <el-empty v-else description="暂无可展示的原文，请下载原文件" />
        </div>
        <div class="mt-8px text-right">
          <el-button link type="primary" @click="download">下载原文</el-button>
        </div>
      </el-tab-pane>
      <el-tab-pane label="Markdown" :name="AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN">
        <template v-if="markdown?.mdContent">
          <el-alert
            v-if="markdown.mdSource === 'ORIGINAL'"
            type="info"
            :closable="false"
            show-icon
            class="mb-8px"
            title="Markdown 源文件原文（Tika 读取），不是 Docling 转换结果"
          />
          <MarkdownView :content="markdown.mdContent" />
        </template>
        <el-empty v-else :description="markdown?.mdEmptyReason || '解析器未产出 Markdown'" />
      </el-tab-pane>
      <el-tab-pane label="解析摘要" :name="AiKnowledgeDocumentPreviewTypeEnum.SUMMARY">
        <el-descriptions v-if="summary" :column="2" border>
          <el-descriptions-item label="页数">{{ summary.pageCount ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="结构元素">{{
            summary.elementCount ?? '-'
          }}</el-descriptions-item>
          <el-descriptions-item label="表格">{{ summary.tableCount ?? '-' }}</el-descriptions-item>
          <el-descriptions-item label="图片">{{ summary.imageCount ?? 0 }}</el-descriptions-item>
          <el-descriptions-item label="分段数">
            {{ summary.chunkCount ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="字符数">
            {{ summary.contentLength ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="Token 数">{{ summary.tokens ?? '-' }}</el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <Tooltip
                title="解析引擎"
                message="Tika 直接读取文档正文，无需独立服务，PDF 内图片可由 PDFBox 提取；Docling 为独立解析服务，可配置扫描页 OCR 与表格结构识别"
              />
            </template>
            <el-tag v-if="summary.parseSnapshot?.engine === KnowledgeParseEngineEnum.BUILTIN">
              Tika
            </el-tag>
            <dict-tag
              v-else
              :type="DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE"
              :value="summary.parseSnapshot?.engine"
            />
          </el-descriptions-item>
          <el-descriptions-item label="解析快照" :span="2">
            <pre class="m-0 whitespace-pre-wrap break-all text-12px">{{
              JSON.stringify(summary.parseSnapshot || {}, null, 2)
            }}</pre>
          </el-descriptions-item>
          <el-descriptions-item label="引擎信息" :span="2">
            <pre class="m-0 whitespace-pre-wrap break-all text-12px">{{
              JSON.stringify(summary.engineMetadata || {}, null, 2)
            }}</pre>
          </el-descriptions-item>
          <el-descriptions-item v-if="summary.splitter" label="实际切分器" :span="2">
            {{ summary.splitter }}
          </el-descriptions-item>
        </el-descriptions>
        <el-empty v-else description="暂无解析摘要" />
      </el-tab-pane>
    </el-tabs>
  </Dialog>
</template>

<script setup lang="ts">
import { DICT_TYPE } from '@/utils/dict'
import type { AiKnowledgeDocumentPreviewRespVO } from '@/api/ai1/knowledge/document'
import { previewKnowledgeDocument } from '@/api/ai1/knowledge/document'
import { AiKnowledgeDocumentPreviewTypeEnum } from '@/views/ai1/utils/constants'
import { downloadByUrl } from '@/utils/filt'
import { KnowledgeParseEngineEnum } from '../../../constants'

/** AI 知识库文档预览：原文、Markdown 和解析摘要 */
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
  if (ext === 'pdf') return 'pdf'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return 'image'
  return 'text'
})

/** 按页签加载对应内容 */
const loadTab = async (type: any) => {
  if (!docId.value) return
  const cache = {
    [AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL]: original,
    [AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN]: markdown,
    [AiKnowledgeDocumentPreviewTypeEnum.SUMMARY]: summaryResp
  }[type as string]
  if (!cache || cache.value) return
  loading.value = true
  try {
    cache.value = await previewKnowledgeDocument(docId.value, type)
    doc.value = doc.value || cache.value
  } finally {
    loading.value = false
  }
}

/** 打开弹窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  docId.value = id
  activeTab.value = AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL
  doc.value = undefined
  original.value = undefined
  markdown.value = undefined
  summaryResp.value = undefined
  await loadTab(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL)
}
defineExpose({ open })

/** 下载原文 */
const download = () => {
  if (!doc.value?.url) return
  downloadByUrl({ url: doc.value.url, fileName: doc.value.name })
}
</script>
