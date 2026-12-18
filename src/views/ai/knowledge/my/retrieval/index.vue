<!-- 知识库召回测试页：从知识库列表行操作进入 -->
<script setup lang="ts">
import type {
  AiKnowledgeChunkSearchReqVO,
  AiKnowledgeChunkSearchRespVO
} from '@/api/ai/knowledge/chunk'
import type { AiKnowledgeRespVO, AiKnowledgeSearchConfig } from '@/api/ai/knowledge'

import { useMessage } from '@/hooks/web/useMessage'
import { searchKnowledgeChunk, searchKnowledgeChunkForCompare } from '@/api/ai/knowledge/chunk'
import { getKnowledge, updateKnowledgeSearchConfig } from '@/api/ai/knowledge'
import { ModelSelect } from '@/views/ai/model/components'
import { DICT_TYPE, AiModelTypeEnum, KnowledgeRetrievalModeEnum } from '@/utils/constants'
import { getIntDictOptions, getDictLabel } from '@/utils/dict'
import { formatMsDuration } from '@/utils/date'
import { parseId } from '@/utils'
import { getDefaultSearchConfig } from '@/views/ai/utils'

type SearchItem = AiKnowledgeChunkSearchRespVO['list'][number] // 召回命中结果

defineOptions({ name: 'KnowledgeRetrieval' })

const message = useMessage()
const route = useRoute()
const router = useRouter()

const knowledgeId = ref<number>()
const knowledge = ref<AiKnowledgeRespVO>()
const loading = ref(false)
const saving = ref(false)
const searched = ref(false)
const resp = ref<AiKnowledgeChunkSearchRespVO>()
const queryContent = ref('')
const rerankModelId = ref<number>()
const expanded = reactive<Record<number, boolean>>({})
const overrides = reactive<Record<keyof AiKnowledgeSearchConfig, number | null>>({
  topK: null,
  similarityThreshold: null,
  neighborChunkCount: null,
  recallCandidateCount: null,
  fusionStrategy: null,
  rrfK: null,
  denseWeight: null,
  rerankCandidateCount: null
}) // 本次参数覆盖：全部可空，null 表示沿用库配置

/** 库配置：只用于展示与 placeholder，未配置的字段按默认值展示；召回、重排候选数为空时由后端按 Top K 推导，不套用默认值 */
const libConfig = computed<AiKnowledgeSearchConfig>(() => {
  const config = knowledge.value?.searchConfig || {}
  return {
    ...getDefaultSearchConfig(),
    ...config,
    recallCandidateCount: config.recallCandidateCount,
    rerankCandidateCount: config.rerankCandidateCount
  }
})
const results = computed<SearchItem[]>(() => resp.value?.list || [])
const modeLabel = computed(() =>
  getDictLabel(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE, knowledge.value?.retrievalMode)
)
const stageCosts = computed(() => {
  const cost = resp.value?.diagnostics?.costMs || {}
  const names: Record<string, string> = {
    embeddingAndVector: '向量化与向量检索',
    keyword: '全文检索',
    fusion: '融合',
    rerank: '重排',
    neighbor: '相邻上下文',
    total: '总计'
  }
  const data: Record<string, number> = {}
  Object.entries(cost).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      data[names[key] || key] = value
    }
  })
  return data
})

/** 仅保留有值的覆盖项 */
function getEffectiveOverrides(): AiKnowledgeSearchConfig {
  const data: Record<string, number> = {}
  Object.entries(overrides).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      data[key] = value
    }
  })
  return data as AiKnowledgeSearchConfig
}
const hasOverrides = computed(
  () => Object.keys(getEffectiveOverrides()).length > 0 || !!rerankModelId.value
)

/** 格式化分数 */
function fmt(score?: number) {
  return score === undefined || score === null ? '-' : score.toFixed(4)
}

/** 调用召回测试接口 */
async function getRetrievalResult() {
  if (!queryContent.value) {
    message.warning('请输入测试问题')
    return
  }
  loading.value = true
  resp.value = undefined
  try {
    resp.value = await searchKnowledgeChunk({
      knowledgeId: knowledgeId.value!,
      content: queryContent.value,
      searchConfig: getEffectiveOverrides(),
      rerankModelId: rerankModelId.value
    })
    searched.value = true
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

// ========== 向量 vs 混合对比 ==========

/** 对比的一列：未运行 / 检索中 / 失败 / 完成（完成后再区分无命中、已降级、有结果） */
interface CompareColumn {
  status: 'idle' | 'loading' | 'error' | 'done'
  resp?: AiKnowledgeChunkSearchRespVO
  error?: string
}
type CompareMode = 'VECTOR' | 'HYBRID'
const compareVisible = ref(false)
const comparing = ref(false)
const compareQuery = ref('')
const compare = reactive<Record<CompareMode, CompareColumn>>({
  VECTOR: { status: 'idle' },
  HYBRID: { status: 'idle' }
})

/** 对比模式的召回结果 */
function compareList(mode: CompareMode) {
  return compare[mode].resp?.list || []
}

/** 是否同时被向量、混合检索召回 */
function inBothCompareLists(chunkId: number) {
  return (
    compareList('VECTOR').some((item) => item.chunkId === chunkId) &&
    compareList('HYBRID').some((item) => item.chunkId === chunkId)
  )
}

/** 每列的状态标签 */
function getCompareState(column: CompareColumn): { text: string; type: any } {
  if (column.status === 'idle') {
    return {
      text: '未运行',
      type: 'info'
    }
  }
  if (column.status === 'loading') {
    return {
      text: '检索中',
      type: 'info'
    }
  }
  if (column.status === 'error') {
    return {
      text: '失败',
      type: 'danger'
    }
  }
  const count = column.resp?.list?.length || 0
  if (column.resp?.degraded) {
    return {
      text: `已降级 · ${count} 条`,
      type: 'warning'
    }
  }
  if (count === 0) {
    return {
      text: '无命中',
      type: 'info'
    }
  }
  return { text: `${count} 条`, type: 'success' }
}
const compareColumns = computed(() =>
  (
    [
      { mode: KnowledgeRetrievalModeEnum.VECTOR, label: '向量检索' },
      { mode: KnowledgeRetrievalModeEnum.HYBRID, label: '混合检索' }
    ] as { mode: CompareMode; label: string }[]
  ).map((column) => ({ ...column, state: getCompareState(compare[column.mode]) }))
)

/** 同一问题、同一组参数并行检索两次，只有检索方式不同；检索方式只随本次请求发送 */
async function handleCompare() {
  if (!queryContent.value) {
    message.warning('请输入测试问题')
    return
  }
  compareVisible.value = true
  comparing.value = true
  compareQuery.value = queryContent.value
  const req: AiKnowledgeChunkSearchReqVO = {
    knowledgeId: knowledgeId.value!,
    content: queryContent.value,
    searchConfig: getEffectiveOverrides(),
    rerankModelId: rerankModelId.value
  }
  try {
    await Promise.all(
      (Object.keys(compare) as CompareMode[]).map(async (mode) => {
        const column = compare[mode]
        column.status = 'loading'
        column.resp = undefined
        column.error = undefined
        try {
          const result = await searchKnowledgeChunkForCompare({
            ...req,
            retrievalMode: mode
          })
          if ('failed' in result) {
            column.status = 'error'
            column.error = result.msg
          } else {
            column.status = 'done'
            column.resp = result
          }
        } catch (error) {
          column.status = 'error'
          column.error = error instanceof Error ? error.message : '请求失败，请稍后重试'
        }
      })
    )
  } finally {
    comparing.value = false
  }
}

/** 保存为库配置：searchConfig 由后端与库配置逐字段合并；不改重排模型时沿用库的重排模型 */
async function handleSaveConfig() {
  try {
    await message.confirm('确认把本次测试参数保存为知识库配置吗？')
  } catch {
    return
  }
  saving.value = true
  try {
    await updateKnowledgeSearchConfig({
      id: knowledgeId.value!,
      searchConfig: getEffectiveOverrides(),
      rerankModelId: rerankModelId.value ?? knowledge.value?.rerankModelId ?? null
    })
    message.success('已保存为库配置')
    await loadKnowledge()
    Object.keys(overrides).forEach(
      (key) => (overrides[key as keyof AiKnowledgeSearchConfig] = null)
    )
    rerankModelId.value = undefined
  } finally {
    saving.value = false
  }
}

/** 文档名、分段号、页码、章节跳到分段页，按 documentId、chunkId 定位 */
function goChunk(item: SearchItem) {
  router.push({
    name: 'AiKnowledgeChunk',
    query: { documentId: item.documentId, chunkId: item.chunkId }
  })
}

/** 加载知识库 */
async function loadKnowledge() {
  knowledge.value = await getKnowledge(knowledgeId.value!)
}

/** 初始化 */
onMounted(async () => {
  // 如果知识库 ID 不存在，显示错误提示并关闭页面
  const id = parseId(route.query.knowledgeId)
  if (!id) {
    message.error('知识库 ID 不存在，无法进行召回测试')
    router.back()
    return
  }
  knowledgeId.value = id
  await loadKnowledge()
})
</script>

<template>
  <div class="flex w-full gap-20px">
    <!-- 左栏：当前配置与本次测试参数 -->
    <ContentWrap class="min-w-320px w-360px flex-shrink-0">
      <div class="mb-12px">
        <h3 class="m-0 mb-5px">召回测试</h3>
        <div class="text-14px text-gray-500">{{ knowledge?.name }}</div>
      </div>

      <!-- 当前库配置（只读） -->
      <div class="mb-12px rounded bg-gray-50 p-10px text-12px text-gray-600">
        <div>
          当前配置：{{ modeLabel }} · Top K {{ libConfig.topK }} · 阈值
          {{ libConfig.similarityThreshold }} · 相邻 {{ libConfig.neighborChunkCount ?? 0 }}
        </div>
        <div v-if="knowledge?.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID" class="mt-2px">
          融合
          <!-- DONE @AI：libConfig.fusionStrategy === KnowledgeFusionStrategyEnum.WEIGHTED_SUM ? '加权和' : 'RRF' 有字典么？ -->
          {{ getDictLabel(DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY, libConfig.fusionStrategy) }}
          · 候选
          {{ libConfig.recallCandidateCount }}
        </div>
      </div>

      <div class="relative mb-10px">
        <el-input
          v-model="queryContent"
          type="textarea"
          :rows="5"
          maxlength="200"
          placeholder="请输入测试问题"
        />
      </div>

      <!-- DONE @AI：size 改成小的，会不会不太好？（感觉没这么美观？？？）【另外，每个 width 100% 哈】 -->
      <div class="mb-6px text-13px font-bold">本次测试参数（留空表示沿用库配置）</div>
      <el-form label-width="110px">
        <el-form-item label="Top K">
          <el-input-number
            v-model="overrides.topK"
            class="!w-full"
            :min="1"
            :max="100"
            :value-on-clear="null"
            :placeholder="String(libConfig.topK ?? '')"
          />
        </el-form-item>
        <el-form-item label="相似度阈值">
          <el-input-number
            v-model="overrides.similarityThreshold"
            class="!w-full"
            :min="0"
            :max="1"
            :step="0.05"
            :precision="2"
            :value-on-clear="null"
            :placeholder="String(libConfig.similarityThreshold ?? '')"
          />
        </el-form-item>
        <el-form-item label="相邻上下文段数">
          <el-input-number
            v-model="overrides.neighborChunkCount"
            class="!w-full"
            :min="0"
            :max="3"
            :value-on-clear="null"
            :placeholder="String(libConfig.neighborChunkCount ?? '')"
          />
        </el-form-item>
        <el-form-item label="重排模型">
          <ModelSelect
            v-model="rerankModelId"
            :type="AiModelTypeEnum.RERANK"
            clearable
            placeholder="沿用库配置"
            class="!w-full"
          />
        </el-form-item>
        <el-form-item label="召回候选上限">
          <el-input-number
            v-model="overrides.recallCandidateCount"
            class="!w-full"
            :min="1"
            :max="500"
            :value-on-clear="null"
            :placeholder="String(libConfig.recallCandidateCount ?? '')"
          />
        </el-form-item>
        <el-form-item label="融合策略">
          <el-select
            v-model="overrides.fusionStrategy"
            clearable
            placeholder="沿用库配置"
            class="!w-full"
          >
            <el-option
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY)"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="RRF K">
          <el-input-number
            v-model="overrides.rrfK"
            class="!w-full"
            :min="1"
            :max="200"
            :value-on-clear="null"
            :placeholder="String(libConfig.rrfK ?? '')"
          />
        </el-form-item>
        <el-form-item label="向量权重">
          <el-input-number
            v-model="overrides.denseWeight"
            class="!w-full"
            :min="0"
            :max="1"
            :step="0.1"
            :precision="2"
            :value-on-clear="null"
            :placeholder="String(libConfig.denseWeight ?? '')"
          />
        </el-form-item>
        <el-form-item label="重排候选数">
          <el-input-number
            v-model="overrides.rerankCandidateCount"
            class="!w-full"
            :min="1"
            :max="200"
            :value-on-clear="null"
            :placeholder="String(libConfig.rerankCandidateCount ?? '')"
          />
        </el-form-item>
      </el-form>
      <div class="flex justify-between">
        <el-button :disabled="!hasOverrides" :loading="saving" @click="handleSaveConfig">
          保存为库配置
        </el-button>
        <el-button type="primary" @click="getRetrievalResult" :loading="loading">
          {{ searched ? '重新测试' : '开始测试' }}
        </el-button>
      </div>
      <el-divider class="!my-12px" />
      <el-button class="w-full" :loading="comparing" @click="handleCompare">
        向量 vs 混合对比
      </el-button>
      <div class="mt-4px text-12px text-gray-400">
        同一问题、同一组参数分别按向量、混合检索；检索方式只作用于本次请求，不修改库配置
      </div>
    </ContentWrap>

    <!-- 右栏：结果 -->
    <ContentWrap class="min-w-300px flex-1">
      <!-- 向量 vs 混合对比 -->
      <div v-if="compareVisible" class="mb-16px">
        <div class="mb-8px flex items-center">
          <span class="font-bold">向量 vs 混合对比</span>
          <span class="ml-8px text-12px text-gray-400">「{{ compareQuery }}」</span>
          <el-link class="!ml-auto" type="info" underline="never" @click="compareVisible = false">
            关闭对比
          </el-link>
        </div>
        <div class="grid grid-cols-2 gap-12px">
          <div
            v-for="column in compareColumns"
            :key="column.mode"
            class="min-w-0 rounded border border-solid border-gray-200 p-10px"
          >
            <div class="mb-8px flex items-center gap-6px">
              <span class="font-bold">{{ column.label }}</span>
              <el-tag size="small" :type="column.state.type">{{ column.state.text }}</el-tag>
              <span
                v-if="compare[column.mode].resp?.diagnostics?.costMs?.total != null"
                class="ml-auto text-12px text-gray-400"
              >
                {{ formatMsDuration(compare[column.mode].resp!.diagnostics!.costMs!.total) }}
              </span>
            </div>
            <el-alert
              v-if="compare[column.mode].status === 'error'"
              type="error"
              :closable="false"
              :title="compare[column.mode].error"
            />
            <el-alert
              v-else-if="compare[column.mode].resp?.degraded"
              type="warning"
              :closable="false"
              class="mb-8px"
            >
              <div
                v-for="(reason, index) in compare[column.mode].resp!.degradeReasons"
                :key="index"
              >
                {{ reason }}
              </div>
            </el-alert>
            <div
              v-if="compare[column.mode].status === 'done' && !compareList(column.mode).length"
              class="py-12px text-center text-12px text-gray-400"
            >
              没有命中：可调低相似度阈值或加大 Top K
            </div>
            <div
              v-for="(item, index) in compareList(column.mode)"
              :key="item.chunkId"
              class="mb-8px rounded bg-gray-50 p-8px text-12px"
            >
              <div class="mb-4px flex flex-wrap items-center gap-4px text-gray-500">
                <span class="font-bold text-gray-700">#{{ index + 1 }}</span>
                <el-link type="primary" underline="never" class="!text-12px" @click="goChunk(item)">
                  {{ item.documentName || '未知文档'
                  }}{{ item.sort != null ? ` · 分段 #${item.sort}` : '' }}
                </el-link>
                <el-tag v-if="inBothCompareLists(item.chunkId)" size="small" type="success">
                  两边都命中
                </el-tag>
                <span class="ml-auto">{{ fmt(item.score) }}</span>
              </div>
              <div class="line-clamp-3 whitespace-pre-wrap">{{ item.content }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 各阶段条数与耗时 -->
      <div v-if="resp?.diagnostics" class="mb-12px flex flex-wrap gap-8px">
        <el-tag type="info">向量 {{ resp.diagnostics.vectorCount ?? 0 }} 条</el-tag>
        <el-tag type="info">关键词 {{ resp.diagnostics.keywordCount ?? 0 }} 条</el-tag>
        <el-tag type="info">融合 {{ resp.diagnostics.fusedCount ?? 0 }} 条</el-tag>
        <el-tag type="info">重排 {{ resp.diagnostics.rerankCount ?? 0 }} 条</el-tag>
        <el-tag v-for="(cost, name) in stageCosts" :key="name" type="success">
          {{ name }} {{ formatMsDuration(cost) }}
        </el-tag>
      </div>
      <el-alert
        v-if="resp?.degraded"
        type="warning"
        show-icon
        :closable="false"
        class="mb-12px"
        title="已降级"
      >
        <div v-for="(reason, index) in resp.degradeReasons" :key="index">{{ reason }}</div>
      </el-alert>

      <el-empty v-if="loading" description="正在检索中..." />
      <div v-else-if="results.length > 0" class="mb-15px font-bold"
        >{{ results.length }} 个召回段落</div
      >
      <el-empty
        v-else-if="searched"
        description="没有命中：可在本次测试参数里调低相似度阈值，或加大 Top K"
      />
      <el-empty v-else description="暂无召回结果" />

      <div
        v-for="item in results"
        :key="item.chunkId"
        class="mb-20px rounded border border-solid border-gray-200 p-15px"
      >
        <div class="mb-8px flex flex-wrap items-center gap-6px text-12px">
          <DictTag :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="item.source!" />
          <el-tag v-if="item.vectorScore != null" size="small" type="info">
            向量 {{ fmt(item.vectorScore) }}
          </el-tag>
          <el-tag v-if="item.keywordScore != null" size="small" type="info">
            关键词 {{ fmt(item.keywordScore) }}
          </el-tag>
          <el-tag v-if="item.fusedScore != null" size="small" type="success">
            融合 {{ fmt(item.fusedScore) }}
          </el-tag>
          <el-tag v-if="item.rerankScore != null" size="small" type="danger">
            重排 {{ fmt(item.rerankScore) }}
          </el-tag>
          <span class="ml-auto text-gray-400">
            {{ item.contentLength }} 字符 · {{ item.tokens }} Token
          </span>
        </div>

        <!-- 相邻上下文：前 -->
        <template v-if="expanded[item.chunkId] && item.neighborBefore?.length">
          <div class="mb-4px text-12px text-gray-500">相邻上下文（前）</div>
          <div
            v-for="neighbor in item.neighborBefore"
            :key="neighbor.chunkId"
            class="mb-4px whitespace-pre-wrap rounded border border-dashed border-gray-200 p-8px text-12px text-gray-600"
          >
            <span v-if="neighbor.sort != null" class="mr-4px text-gray-400"
              >#{{ neighbor.sort }}</span
            >
            {{ neighbor.content }}
          </div>
        </template>

        <div class="mb-4px text-12px text-gray-500">命中分段</div>
        <div
          class="mb-10px overflow-hidden whitespace-pre-wrap rounded bg-gray-50 p-10px text-13px"
          :class="{ 'line-clamp-3': !expanded[item.chunkId] }"
        >
          {{ item.content }}
        </div>

        <!-- 相邻上下文：后 -->
        <template v-if="expanded[item.chunkId] && item.neighborAfter?.length">
          <div class="mb-4px text-12px text-gray-500">相邻上下文（后）</div>
          <div
            v-for="neighbor in item.neighborAfter"
            :key="neighbor.chunkId"
            class="mb-4px whitespace-pre-wrap rounded border border-dashed border-gray-200 p-8px text-12px text-gray-600"
          >
            <span v-if="neighbor.sort != null" class="mr-4px text-gray-400"
              >#{{ neighbor.sort }}</span
            >
            {{ neighbor.content }}
          </div>
        </template>

        <!-- 图片文字证据与原图 -->
        <div v-if="item.images?.length" class="my-10px flex flex-wrap gap-10px">
          <div v-for="(img, index) in item.images" :key="img.id" class="w-150px text-12px">
            <el-image
              :src="img.url"
              :preview-src-list="item.images.map((i) => i.url)"
              :initial-index="index"
              fit="cover"
              class="h-90px w-150px rounded"
            />
            <el-tag size="small" type="success" class="mt-4px">直接命中</el-tag>
            <div v-if="img.figureNo || img.figureTitle" class="truncate">
              {{ [img.figureNo, img.figureTitle].filter(Boolean).join(' ') }}
            </div>
            <div v-if="img.sectionTitle" class="truncate">
              <el-link type="primary" underline="never" @click="goChunk(item)">
                {{ img.sectionTitle }}
              </el-link>
            </div>
            <div v-if="img.pageNo">
              <el-link type="primary" underline="never" @click="goChunk(item)">
                第 {{ img.pageNo }} 页
              </el-link>
            </div>
            <div v-if="img.caption" class="line-clamp-2 text-gray-500">{{ img.caption }}</div>
            <div v-if="img.ocrText" class="line-clamp-2 text-gray-500">OCR：{{ img.ocrText }}</div>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <div class="flex items-center text-13px text-gray-500">
            <Icon icon="ep:document" class="mr-5px" />
            <el-link type="primary" underline="never" @click="goChunk(item)">
              {{ item.documentName || '未知文档' }}
            </el-link>
            <span v-if="item.sort != null" class="ml-8px">
              ·
              <el-link type="primary" underline="never" @click="goChunk(item)">
                分段 #{{ item.sort }}
              </el-link>
            </span>
          </div>
          <el-button size="small" @click="expanded[item.chunkId] = !expanded[item.chunkId]">
            {{ expanded[item.chunkId] ? '收起' : '展开' }}
            <Icon :icon="expanded[item.chunkId] ? 'ep:arrow-up' : 'ep:arrow-down'" />
          </el-button>
        </div>
      </div>
    </ContentWrap>
  </div>
</template>
