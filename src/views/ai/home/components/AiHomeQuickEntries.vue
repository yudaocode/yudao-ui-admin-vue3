<!-- TODO @AI：QuickEntryList？更符合一点？ -->
<template>
  <!-- 快捷入口与市场：同一张卡，宽时左右并排，窄时上下堆叠 -->
  <div class="ai-home-card ai-home-quick mb-16px p-24px pt-20px">
    <div class="ai-home-quick__body">
      <!-- 快捷入口 -->
      <div class="min-w-0">
        <div class="mb-16px flex items-center">
          <span class="text-16px font-600 text-[var(--el-text-color-primary)]">快捷入口</span>
          <span class="ml-10px min-w-0 truncate text-12px text-[var(--el-text-color-secondary)]">
            常用配置与创作工具
          </span>
        </div>
        <!-- 列数按可用宽度自动排布，每个入口至少 140px，避免标题被截断 -->
        <div v-if="quickEntries.length > 0" class="ai-home-quick__entries grid gap-12px">
          <div
            v-for="entry in quickEntries"
            :key="entry.key"
            class="ai-home-entry flex cursor-pointer items-center gap-8px rounded-8px p-10px"
            @click="push(entry.path)"
          >
            <div class="ai-home-entry__icon flex shrink-0 items-center justify-center rounded-8px">
              <Icon :icon="entry.icon" :size="17" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-14px font-500 text-[var(--el-text-color-primary)]">
                {{ entry.title }}
              </div>
              <div class="mt-3px truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ getEntryDescription(entry) }}
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else :image-size="48" description="暂无可访问的入口" class="!p-0" />
      </div>
      <!-- 市场：单独的 2×2 组 -->
      <div class="ai-home-quick__market">
        <div class="mb-16px flex items-center">
          <span class="text-16px font-600 text-[var(--el-text-color-primary)]">市场</span>
          <span class="ml-10px min-w-0 truncate text-12px text-[var(--el-text-color-secondary)]">
            发现公开资源
          </span>
        </div>
        <div class="ai-home-quick__markets grid gap-8px">
          <el-button
            v-for="market in MARKET_ENTRIES"
            :key="market.path"
            round
            size="small"
            class="!ml-0"
            @click="push(market.path)"
          >
            {{ market.title }}
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AgentApi } from '@/api/ai/agent'
import { SkillApi } from '@/api/ai/skill'
import { McpApi } from '@/api/ai/mcp'
import { KnowledgeApi } from '@/api/ai/knowledge'

/** AI 首页：快捷入口与市场 */
defineOptions({ name: 'AiHomeQuickEntries' })

const router = useRouter() // 路由
const { push } = router

interface QuickEntry {
  key: string
  title: string
  icon: string
  path: string
  description?: string // 固定描述；为空时展示「我的 x 个」
}

const CREATION_ORDER = [
  'write',
  'image',
  'music',
  'video',
  'mindmap',
  'ppt',
  'speech',
  'asr',
  'ocr',
  'drama'
]

const MARKET_ENTRIES = [
  { title: 'Agent 市场', path: '/ai/agent/market' },
  { title: '技能市场', path: '/ai/skill/market' },
  { title: 'MCP 市场', path: '/ai/mcp/market' },
  { title: '知识库市场', path: '/ai/knowledge/market' }
]

/** 路径是否可访问：已注册路由，且不是 404 兜底 */
const isAccessible = (path: string) => {
  const matched = router.resolve(path).matched
  return matched.length > 0 && !matched[matched.length - 1].path.includes(':pathMatch')
}

/** AI 创作坊是目录节点，没有落地页：取第一个可访问的创作页面 */
const getCreationPath = () => {
  const paths = router
    .getRoutes()
    .filter(
      (item) =>
        item.path.startsWith('/ai/creation/') &&
        !item.path.includes(':') &&
        !item.meta?.hidden &&
        item.children.length === 0
    )
    .map((item) => item.path)
  const index = (path: string) => {
    const order = CREATION_ORDER.indexOf(path.split('/')[3])
    return order < 0 ? CREATION_ORDER.length : order
  }
  return paths.sort((a, b) => index(a) - index(b) || a.length - b.length)[0]
}

/** 快捷入口：只保留当前用户可访问的 */
const quickEntries: QuickEntry[] = (
  [
    { key: 'agent', title: 'Agent 配置', icon: 'ep:cpu', path: '/ai/agent' },
    { key: 'skill', title: '技能配置', icon: 'ep:magic-stick', path: '/ai/skill' },
    { key: 'mcp', title: 'MCP 配置', icon: 'ep:share', path: '/ai/mcp' },
    { key: 'knowledge', title: 'AI 知识库', icon: 'ep:notebook', path: '/ai/knowledge' },
    {
      key: 'creation',
      title: 'AI 创作坊',
      icon: 'ep:edit-pen',
      path: getCreationPath() || '',
      description: '写作 · 绘图 · 音乐'
    },
    {
      key: 'workflow',
      title: 'AI 工作流',
      icon: 'ep:set-up',
      path: '/ai/workflow',
      description: '运行已启用的流程'
    }
  ] as QuickEntry[]
).filter((entry) => entry.path && isAccessible(entry.path))

const resourceCounts = reactive<Record<string, number | undefined>>({}) // 我的资源数量，取自个人分页的 total

/** 入口描述：固定描述，或我的资源数量 */
const getEntryDescription = (entry: QuickEntry) => {
  if (entry.description) {
    return entry.description
  }
  const count = resourceCounts[entry.key]
  return count === undefined ? '我的资源' : `我的 ${count} 个`
}

/** 加载我的资源数量：各取个人分页的 total，互不影响；失败时不展示数量 */
const getResourceCounts = () => {
  const params = { pageNo: 1, pageSize: 1 }
  const loaders: Record<string, () => Promise<{ total: number }>> = {
    agent: () => AgentApi.getAgentMyPage(params),
    skill: () => SkillApi.getSkillMyPage(params),
    mcp: () => McpApi.getMcpMyPage(params),
    knowledge: () => KnowledgeApi.getKnowledgeMyPage(params)
  }
  quickEntries.forEach((entry) => {
    loaders[entry.key]?.()
      .then((data) => (resourceCounts[entry.key] = data?.total))
      .catch(() => (resourceCounts[entry.key] = undefined))
  })
}

defineExpose({ getResourceCounts }) // 提供刷新方法，首页再次激活时调用
</script>

<style lang="scss" scoped>
// 卡片自身作为容器：按卡片实际宽度决定入口列数与市场位置
.ai-home-quick {
  container-type: inline-size;

  // 手机宽度：收窄卡片内边距
  @media (width < 768px) {
    padding: 16px;
  }

  &__entries {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }

  &__markets {
    grid-template-columns: repeat(2, max-content);
  }

  // 默认上下堆叠：市场在入口下方，用分隔线隔开
  &__market {
    padding-top: 16px;
    margin-top: 16px;
    border-top: 1px solid var(--el-border-color-lighter);
  }
}

// 足够宽时左右并排：入口在左，市场在右并用竖线隔开
@container (width >= 720px) {
  .ai-home-quick__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .ai-home-quick__market {
    padding-top: 0;
    padding-left: 16px;
    margin-top: 0;
    margin-left: 16px;
    border-top: none;
    border-left: 1px solid var(--el-border-color-lighter);
  }
}

.ai-home-entry {
  background-color: var(--el-fill-color-extra-light);
  border: 1px solid var(--el-border-color-lighter);
  transition: border-color 0.2s;

  &:hover {
    border-color: var(--el-color-primary-light-5);
  }

  &__icon {
    width: 32px;
    height: 32px;
    color: var(--el-color-primary);
    background-color: var(--el-color-primary-light-9);
  }
}
</style>
