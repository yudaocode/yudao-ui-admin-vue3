<!-- AI Agent 编排台的架构图：只读，按表单当前的值展示 Agent 与模型、挂载资源、其他能力的关系，未启用的不展示 -->
<script setup lang="ts">
import type { AiAgentSaveReqVO } from '@/api/ai1/agent'

import { Handle, MarkerType, Position, VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'

import { AiModelTypeEnum } from '@/utils/constants'
import { getSimpleAgentList } from '@/api/ai1/agent'
import { getSimpleModelList } from '@/api/ai1/model'
import { getSimpleToolList } from '@/api/ai1/tool'
import { getSimpleWorkflowList } from '@/api/ai1/workflow'
import { getSimpleMcpList } from '@/api/ai1/mcp'
import { getSimpleKnowledgeList } from '@/api/ai1/knowledge'
import { getSimpleSkillList } from '@/api/ai1/skill'
import { getUsableSandboxConfigSimpleList } from '@/api/ai1/sandbox'
import { getSimpleHookList } from '@/api/ai1/hook'
import { getSimpleSensitiveWordConfigList } from '@/api/ai1/safety'

defineOptions({ name: 'AiAgentArchitecture' })

const props = defineProps<{ agent: Partial<AiAgentSaveReqVO> }>()

const FLOW_ID = 'ai-agent-architecture' // 独立的 flow id，避免与其他画布共享状态
const NAME_LIMIT = 4 // 一个节点最多列出的名称数量
const ROW_HEIGHT = 110 // 同一列里节点的纵向间距
const { fitView } = useVueFlow(FLOW_ID)

/** 一类资源：编号 → 名称 */
type NameMap = Map<number, string>
/** 架构图的资源节点 */
interface ResourceNode {
  key: string
  side: 'left' | 'right' // left 指向 Agent（模型、沙箱、Hook、敏感词），right 由 Agent 指向（挂载的资源与能力）
  title: string
  icon: string
  names: string[]
}

const loading = ref(false) // 名称的加载中
const nameMaps = ref<Record<string, NameMap>>({}) // 各类资源的名称，加载失败的类别按编号展示

/** 编号 → 名称；名称没有加载到时展示编号 */
function toNames(kind: string, ids?: (number | undefined)[]) {
  return (ids ?? [])
    .filter((id): id is number => !!id)
    .map((id) => nameMaps.value[kind]?.get(id) ?? `#${id}`)
}

/** 资源节点：只包含已启用并且有内容的 */
const resources = computed<ResourceNode[]>(() => {
  const agent = props.agent
  const list: ResourceNode[] = []
  const add = (
    key: string,
    side: ResourceNode['side'],
    title: string,
    icon: string,
    names: string[]
  ) => {
    if (names.length > 0) {
      list.push({ key, side, title, icon, names })
    }
  }
  add('model', 'left', '模型', 'ep:cpu', toNames('model', [agent.modelId]))
  add('sandbox', 'left', '代码沙箱', 'ep:box', toNames('sandbox', [agent.sandboxConfigId]))
  add('hook', 'left', 'Hook', 'ep:connection', toNames('hook', agent.hookIds))
  if (agent.sensitiveFilterEnabled) {
    add(
      'sensitive',
      'left',
      '敏感词过滤',
      'ep:warning',
      toNames('sensitive', [agent.sensitiveWordConfigId])
    )
  }
  if (agent.toolEnabled) {
    add('tool', 'right', '工具', 'ep:tools', toNames('tool', agent.toolIds))
  }
  if (agent.workflowEnabled) {
    add('workflow', 'right', '工作流', 'ep:share', toNames('workflow', agent.workflowIds))
  }
  if (agent.mcpEnabled) {
    add('mcp', 'right', 'MCP', 'ep:link', toNames('mcp', agent.mcpIds))
  }
  if (agent.knowledgeEnabled) {
    add('knowledge', 'right', '知识库', 'ep:reading', toNames('knowledge', agent.knowledgeBaseIds))
  }
  if (agent.skillEnabled) {
    add('skill', 'right', 'Skill', 'ep:magic-stick', toNames('skill', agent.skillIds))
  }
  if (agent.subAgentEnabled) {
    add('subAgent', 'right', '子 Agent', 'ep:user', toNames('agent', agent.subAgentIds))
  }
  if (agent.webSearchEnabled) {
    add('webSearch', 'right', '联网搜索', 'ep:search', ['已开启'])
  }
  if (agent.memoryEnabled) {
    add('memory', 'right', '长期记忆', 'ep:collection', ['已开启'])
  }
  if (agent.taskEnabled) {
    add('task', 'right', '任务', 'ep:list', ['todo_write'])
  }
  if (agent.askQuestionEnabled) {
    add('askQuestion', 'right', '向用户提问', 'ep:chat-dot-round', ['ask_question'])
  }
  return list
})

/** 节点：Agent 居中，两侧各一列，按列内数量垂直居中 */
const nodes = computed(() => {
  const left = resources.value.filter((item) => item.side === 'left')
  const right = resources.value.filter((item) => item.side === 'right')
  const column = (items: ResourceNode[], x: number) =>
    items.map((item, index) => ({
      id: item.key,
      type: 'resource',
      position: { x, y: (index - (items.length - 1) / 2) * ROW_HEIGHT },
      data: item
    }))
  return [
    {
      id: 'agent',
      type: 'agent',
      position: { x: 0, y: 0 },
      data: {
        title: props.agent.name || '未命名 Agent',
        subtitle:
          `v${props.agent.version || '1.0.0'}` +
          (props.agent.maxIterations != null ? ` · 最多 ${props.agent.maxIterations} 轮` : ''),
        avatar: props.agent.avatar
      }
    },
    ...column(left, -250),
    ...column(right, 260)
  ]
})

/** 连线：左侧指向 Agent，Agent 指向右侧 */
const edges = computed(() =>
  resources.value.map((item) => ({
    id: `edge-${item.key}`,
    source: item.side === 'left' ? item.key : 'agent',
    target: item.side === 'left' ? 'agent' : item.key,
    markerEnd: MarkerType.ArrowClosed
  }))
)

/** 适应画布 */
function fit() {
  return fitView({ padding: 0.08, maxZoom: 1 })
}
watch(
  () => resources.value.length,
  async () => {
    await nextTick()
    fit()
  }
)

/** 加载各类资源的名称：互不影响，失败的类别按编号展示 */
async function loadNames() {
  loading.value = true
  try {
    const loaders: Record<string, () => Promise<{ id?: number; name?: string }[]>> = {
      model: () => getSimpleModelList(AiModelTypeEnum.CHAT),
      tool: () => getSimpleToolList(),
      workflow: () => getSimpleWorkflowList(),
      mcp: () => getSimpleMcpList(),
      knowledge: () => getSimpleKnowledgeList(),
      skill: () => getSimpleSkillList(),
      agent: () => getSimpleAgentList(),
      sandbox: () => getUsableSandboxConfigSimpleList(),
      hook: () => getSimpleHookList(),
      sensitive: () => getSimpleSensitiveWordConfigList()
    }
    const kinds = Object.keys(loaders)
    const results = await Promise.allSettled(kinds.map((kind) => loaders[kind]()))
    const maps: Record<string, NameMap> = {}
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        maps[kinds[index]] = new Map(result.value.map((item) => [item.id!, item.name ?? '']))
      }
    })
    nameMaps.value = maps
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  loadNames()
})

/** 供编排台在页签切回时重新适应画布 */
defineExpose({ fit })
</script>

<template>
  <div v-loading="loading" class="h-560px">
    <VueFlow
      :id="FLOW_ID"
      :nodes="nodes"
      :edges="edges"
      :min-zoom="0.3"
      :max-zoom="1.5"
      :nodes-connectable="false"
      :elements-selectable="false"
      :delete-key-code="null"
      @nodes-initialized="fit"
    >
      <Background :gap="22" :size="1" />
      <template #node-agent="{ data }">
        <div
          class="w-190px flex items-center gap-10px border-2 border-[var(--el-color-primary)] rounded-8px border-solid bg-[var(--el-bg-color)] px-12px py-10px"
        >
          <Handle type="target" :position="Position.Left" />
          <el-avatar :size="36" :src="data.avatar || undefined" class="flex-shrink-0">
            <Icon icon="ep:cpu" />
          </el-avatar>
          <div class="min-w-0">
            <div class="truncate font-bold">{{ data.title }}</div>
            <div class="truncate text-12px text-[var(--el-text-color-secondary)]">
              {{ data.subtitle }}
            </div>
          </div>
          <Handle type="source" :position="Position.Right" />
        </div>
      </template>
      <template #node-resource="{ data }">
        <div
          class="w-180px border border-[var(--el-border-color)] rounded-6px border-solid bg-[var(--el-bg-color)] px-10px py-8px"
        >
          <Handle v-if="data.side === 'right'" type="target" :position="Position.Left" />
          <div class="flex items-center gap-6px">
            <Icon :icon="data.icon" class="flex-shrink-0 text-[var(--el-color-primary)]" />
            <span class="text-13px font-bold">{{ data.title }}</span>
            <el-tag v-if="data.names.length > 1" size="small" round>{{ data.names.length }}</el-tag>
          </div>
          <div
            v-for="(name, index) in data.names.slice(0, NAME_LIMIT)"
            :key="index"
            class="truncate text-12px text-[var(--el-text-color-secondary)]"
            :title="name"
          >
            {{ name }}
          </div>
          <div
            v-if="data.names.length > NAME_LIMIT"
            class="text-12px text-[var(--el-text-color-placeholder)]"
          >
            等 {{ data.names.length }} 项
          </div>
          <Handle v-if="data.side === 'left'" type="source" :position="Position.Right" />
        </div>
      </template>
    </VueFlow>
  </div>
</template>
