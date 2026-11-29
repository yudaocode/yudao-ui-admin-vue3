<!-- AI 会话的来源栏：展示单条助手消息的网页、知识引用；整个会话共用一个，窄屏时叠在会话上方 -->
<template>
  <aside
    v-if="message"
    ref="rootRef"
    tabindex="-1"
    aria-label="消息来源"
    class="session-sources"
    @keydown.esc.stop="emit('close')"
  >
    <!-- 标题：两类来源都有时可切换 -->
    <div
      class="h-52px flex flex-shrink-0 items-center gap-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid pl-16px pr-8px"
    >
      <el-radio-group
        v-if="webPages.length > 0 && chunkCount > 0"
        :model-value="activeType"
        size="small"
        @update:model-value="(value) => emit('update:type', value as string)"
      >
        <el-radio-button value="web">{{ webLabel }}</el-radio-button>
        <el-radio-button value="knowledge">{{ knowledgeLabel }}</el-radio-button>
      </el-radio-group>
      <span v-else class="text-14px font-600 text-[var(--el-text-color-primary)]">
        {{ (activeType === AiSessionSourceTypeEnum.WEB ? webLabel : knowledgeLabel) || '来源' }}
      </span>
      <el-button
        text
        circle
        class="!ml-auto"
        title="关闭来源栏"
        aria-label="关闭来源栏"
        @click="emit('close')"
      >
        <Icon icon="ep:close" :size="16" />
      </el-button>
    </div>

    <!-- 内容：独立滚动 -->
    <div class="min-h-0 flex-1 overflow-y-auto px-16px py-4px">
      <!-- 网页：标题、站点与原链接、摘要 -->
      <ol
        v-if="activeType === AiSessionSourceTypeEnum.WEB && webPages.length > 0"
        class="m-0 list-none p-0"
      >
        <li
          v-for="(page, index) in webPages"
          :key="index"
          class="flex gap-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid py-10px last:border-b-none"
        >
          <span
            class="w-16px flex-shrink-0 text-right text-12px leading-20px text-[var(--el-text-color-placeholder)]"
          >
            {{ index + 1 }}
          </span>
          <div class="min-w-0 flex-1">
            <!-- 标题：只有 http(s) 地址才可点击 -->
            <component
              :is="getWebPageHref(page) ? 'a' : 'span'"
              :href="getWebPageHref(page)"
              target="_blank"
              rel="noopener noreferrer"
              class="line-clamp-2 break-words text-13px font-500 leading-20px no-underline"
              :class="
                getWebPageHref(page)
                  ? 'text-[var(--el-color-primary)] hover:underline'
                  : 'text-[var(--el-text-color-primary)]'
              "
              :title="page.title"
            >
              {{ page.title || page.name || page.url || '未命名网页' }}
            </component>
            <div
              v-if="(page.title && page.name) || page.url"
              class="truncate text-12px leading-18px text-[var(--el-text-color-placeholder)]"
              :title="page.url"
            >
              <template v-if="page.title && page.name">
                {{ page.name }}<template v-if="page.url"> · </template>
              </template>
              {{ page.url }}
            </div>
            <div
              v-if="page.summary || page.snippet"
              class="line-clamp-6 mt-4px break-words text-12px leading-[1.6] text-[var(--el-text-color-secondary)]"
            >
              {{ page.summary || page.snippet }}
            </div>
          </div>
        </li>
      </ol>

      <!-- 知识引用：知识库 > 文档 > 分段，文档为阅读重点 -->
      <template v-else-if="activeType === AiSessionSourceTypeEnum.KNOWLEDGE && chunkCount > 0">
        <section v-for="knowledge in knowledgeGroups" :key="knowledge.key" class="py-8px">
          <!-- 知识库：没有名称时只作为次要的分组信息 -->
          <div
            v-if="knowledge.id != null || knowledgeGroups.length > 1"
            class="mb-6px flex items-center gap-6px text-12px text-[var(--el-text-color-secondary)]"
          >
            <Icon icon="ep:collection" :size="13" class="flex-shrink-0" />
            <span>{{ knowledge.id != null ? `知识库 #${knowledge.id}` : '未标注知识库' }}</span>
            <span class="text-[var(--el-text-color-placeholder)]">
              {{ knowledge.documents.length }} 篇文档
            </span>
          </div>
          <div
            v-for="doc in knowledge.documents"
            :key="doc.key"
            class="mb-8px border border-[var(--el-border-color-lighter)] rounded-8px border-solid last:mb-0"
          >
            <div
              class="flex items-start gap-6px rounded-t-8px bg-[var(--el-fill-color-light)] px-12px py-8px"
            >
              <Icon
                icon="ep:document"
                :size="14"
                class="mt-3px flex-shrink-0 text-[var(--el-text-color-secondary)]"
              />
              <span
                class="min-w-0 flex-1 break-words text-13px font-600 leading-20px text-[var(--el-text-color-primary)]"
              >
                {{ doc.name || '未命名文档' }}
              </span>
              <span
                class="flex-shrink-0 text-12px leading-20px text-[var(--el-text-color-placeholder)]"
              >
                {{ doc.chunks.length }} 个分段
              </span>
            </div>
            <div
              v-for="(chunk, index) in doc.chunks"
              :key="index"
              class="border-t border-t-[var(--el-border-color-lighter)] border-t-solid px-12px py-8px"
            >
              <div class="mb-2px text-12px text-[var(--el-text-color-placeholder)]">
                分段{{ chunk.id != null ? ` #${chunk.id}` : ` ${index + 1}` }}
              </div>
              <div
                class="whitespace-pre-wrap break-words text-13px leading-[1.7] text-[var(--el-text-color-regular)]"
                v-text="chunk.content"
              ></div>
            </div>
          </div>
        </section>
      </template>

      <div v-else class="py-32px text-center text-13px text-[var(--el-text-color-placeholder)]">
        暂无来源
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { isUrl } from '@/utils/is'
import type { SessionMessageChunk, SessionMessageWebPage } from '@/api/ai1/session/message'
import { getSessionKnowledgeLabel } from '@/views/ai1/utils/format'
import { getSessionWebPages } from '@/views/ai1/utils/session'
import type { AiSessionMessageItem } from '@/views/ai1/utils/session'
import { AiSessionSourceTypeEnum } from '@/views/ai1/utils/constants'

defineOptions({ name: 'AiSessionMessageSources' })

/** 知识引用的文档 */
interface SourceDocument {
  key: string // 分组标识
  name?: string // 文档名称
  chunks: SessionMessageChunk[] // 命中的分段，保持原顺序
}

/** 知识引用的知识库 */
interface SourceKnowledge {
  key: string // 分组标识
  id?: number // 知识库编号，老记录可能为空
  documents: SourceDocument[] // 引用的文档
}

const props = defineProps<{
  message?: AiSessionMessageItem // 查看来源的消息，为空时不展示
  type: string // 来源类型，参见 AiSessionSourceTypeEnum
}>()

const emit = defineEmits<{
  'update:type': [type: string] // 切换来源类型
  close: [] // 关闭
}>()

const rootRef = ref<HTMLElement>() // 来源栏
const webPages = computed(() => getSessionWebPages(props.message?.webSearchPages)) // 去重后的网页
const chunkCount = computed(() => props.message?.chunks?.length || 0) // 知识引用条数
// 标签文案：与消息下方的来源入口同一口径
const webLabel = computed(() =>
  webPages.value.length > 0 ? `${webPages.value.length} 个网页` : ''
)
const knowledgeLabel = computed(() => getSessionKnowledgeLabel(props.message?.chunks))

/** 网页的可点击地址：只有 http(s) 地址才生成链接 */
const getWebPageHref = (page: SessionMessageWebPage) => {
  const url = (page.url || '').trim()
  return isUrl(url) ? url : undefined
}

/** 知识引用分组：按知识库、文档聚合；缺知识库编号的引用归入同一组，缺文档编号时按文档名称聚合 */
const knowledgeGroups = computed(() => {
  const knowledgeMap = new Map<string, SourceKnowledge>()
  const documentMap = new Map<string, SourceDocument>()
  ;(props.message?.chunks || []).forEach((chunk) => {
    const knowledgeKey = chunk.knowledgeId == null ? 'none' : `id:${chunk.knowledgeId}`
    let knowledge = knowledgeMap.get(knowledgeKey)
    if (!knowledge) {
      knowledge = { key: knowledgeKey, id: chunk.knowledgeId ?? undefined, documents: [] }
      knowledgeMap.set(knowledgeKey, knowledge)
    }
    const documentKey =
      knowledgeKey +
      (chunk.documentId == null ? `|name:${chunk.documentName || ''}` : `|id:${chunk.documentId}`)
    let doc = documentMap.get(documentKey)
    if (!doc) {
      doc = { key: documentKey, name: chunk.documentName, chunks: [] }
      documentMap.set(documentKey, doc)
      knowledge.documents.push(doc)
    }
    doc.chunks.push(chunk)
  })
  return [...knowledgeMap.values()]
})

/** 实际展示的来源类型：所选类型没有数据时，展示另一类 */
const activeType = computed<string>(() => {
  if (props.type === AiSessionSourceTypeEnum.WEB) {
    return webPages.value.length > 0 || chunkCount.value === 0
      ? AiSessionSourceTypeEnum.WEB
      : AiSessionSourceTypeEnum.KNOWLEDGE
  }
  return chunkCount.value > 0 || webPages.value.length === 0
    ? AiSessionSourceTypeEnum.KNOWLEDGE
    : AiSessionSourceTypeEnum.WEB
})

/** 打开或切换消息时聚焦来源栏：便于键盘关闭、读屏定位 */
watch(
  () => props.message,
  async (value) => {
    if (value) {
      await nextTick()
      rootRef.value?.focus({ preventScroll: true })
    }
  }
)
</script>

<style scoped>
/* 桌面：与会话并排，正文保持可读 */
.session-sources {
  display: flex;
  width: 360px;
  min-height: 0;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-lighter);
  outline: none;
  flex-direction: column;
  flex-shrink: 0;
}

/* 窄屏：叠在会话上方 */
@media (width <= 1200px) {
  .session-sources {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    width: min(100%, 380px);
    box-shadow: -4px 0 16px rgb(0 0 0 / 12%);
  }
}
</style>
