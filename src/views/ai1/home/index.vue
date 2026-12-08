<template>
  <div class="ai-home">
    <doc-alert title="AI 大模型演示" url="https://doc.iocoder.cn/ai-preview/" />
    <!-- 顶部两栏：左侧继续会话，右侧从 Agent 新建；窄屏先会话后 Agent 堆叠 -->
    <el-row :gutter="16">
      <el-col :xs="24" :lg="12" class="ai-home__col mb-16px">
        <RecentList
          :sessions="recentSessions"
          :total="sessionList.length"
          :loading="sessionLoading"
          @new="handleNewSession"
          @more="openSessionList"
          @open-session="openSession"
        />
      </el-col>
      <el-col :xs="24" :lg="12" class="ai-home__col mb-16px">
        <AgentList
          :agents="commonAgents"
          :loading="agentLoading"
          :last-session="lastSession"
          @new="handleNewSession"
          @open-agent="openAgent"
        />
      </el-col>
    </el-row>

    <QuickEntryList ref="quickEntryListRef" />

    <AiHomeUsage ref="usageRef" />
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { useTagsViewStore } from '@/store/modules/tagsView'
import type { AiSessionRespVO } from '@/api/ai1/session'
import { getSessionMyList } from '@/api/ai1/session'
import type { AiAgentRespVO } from '@/api/ai1/agent'
import { getSimpleAgentList } from '@/api/ai1/agent'
import RecentList from './modules/recent-list.vue'
import AgentList from './modules/agent-list.vue'
import QuickEntryList from './modules/quick-entry-list.vue'
import AiHomeUsage from './modules/home-usage.vue'

// TODO DONE @AI：按照项目的习惯，应该要拆分成多个小组件，拼接吧。（已拆为 modules 下最近会话、常用 Agent、快捷入口、使用概览四个组件，公共方法放 utils.ts）
// TODO @芋艿：待评审；
/** AI 首页 */
defineOptions({ name: 'AiHome' })

const { push } = useRouter() // 路由
const tagsViewStore = useTagsViewStore() // 标签页

const RECENT_SESSION_SIZE = 5 // 最近会话的展示条数
const COMMON_AGENT_SIZE = 6 // 常用 Agent 的展示个数

const quickEntryListRef = ref<InstanceType<typeof QuickEntryList>>() // 快捷入口
const usageRef = ref<InstanceType<typeof AiHomeUsage>>() // 使用概览

// ==================== 会话 ====================

const sessionLoading = ref(true) // 会话的加载中
const sessionList = ref<AiSessionRespVO[]>([]) // 我的全部会话

/** 最近会话：按最近活跃时间倒序 */
const recentSessions = computed(() =>
  [...sessionList.value]
    .sort((a, b) => dayjs(b.updateTime).valueOf() - dayjs(a.updateTime).valueOf())
    .slice(0, RECENT_SESSION_SIZE)
)
const lastSession = computed<AiSessionRespVO | undefined>(() => recentSessions.value[0]) // 最后一条会话

/** 加载我的会话 */
const getSessionList = async () => {
  try {
    sessionList.value = await getSessionMyList()
  } catch {
    sessionList.value = []
  } finally {
    sessionLoading.value = false
  }
}

/**
 * 明确打开 Agent 会话页：与会话页一致，通过 id、agentId 指定目标
 *
 * 会话页已有缓存的标签页时，带上一次性参数 open：会话页在进入前去掉它（标签页不变），
 * 并在缓存页中重新定位到目标，避免停留在上次离开时的会话
 */
const openSessionPage = (query: Record<string, string> = {}) => {
  const cached = tagsViewStore.getVisitedViews.some(
    (view) => view.name === 'AiSession' && !view.meta?.noCache
  )
  push({ name: 'AiSession', query: cached ? { ...query, open: '1' } : query })
}

/** 新建会话：明确进入新会话，即使会话页已缓存、停留在其它会话 */
const handleNewSession = () => {
  openSessionPage()
}

/** 全部会话：仅进入会话页，保持上次离开时的状态 */
const openSessionList = () => {
  push({ name: 'AiSession' })
}

/** 继续会话：定位到指定会话 */
const openSession = (session: AiSessionRespVO) => {
  openSessionPage({ id: String(session.id) })
}

// ==================== 常用 Agent ====================

const agentLoading = ref(true) // Agent 的加载中
const agentList = ref<AiAgentRespVO[]>([]) // 当前可用的 Agent

/** 常用 Agent：先按最近会话用过的顺序，不足时用可用列表补齐；只包含当前可用的 Agent */
const commonAgents = computed(() => {
  const result: AiAgentRespVO[] = []
  const add = (agent?: AiAgentRespVO) => {
    if (agent && result.length < COMMON_AGENT_SIZE && !result.includes(agent)) {
      result.push(agent)
    }
  }
  const sessions = [...sessionList.value].sort(
    (a, b) => dayjs(b.updateTime).valueOf() - dayjs(a.updateTime).valueOf()
  )
  sessions.forEach((session) => add(agentList.value.find((item) => item.id === session.agentId)))
  agentList.value.forEach(add)
  return result
})

/** 加载当前可用的 Agent */
const getAgentList = async () => {
  try {
    agentList.value = await getSimpleAgentList()
  } catch {
    agentList.value = []
  } finally {
    agentLoading.value = false
  }
}

/** 从 Agent 开始新会话：定位到该 Agent 的新会话 */
const openAgent = (agentId: number) => {
  openSessionPage({ agentId: String(agentId) })
}

// ==================== 初始化 ====================

let initialized = false // 是否已完成首次加载

/** 初始化 */
onMounted(async () => {
  quickEntryListRef.value?.getResourceCounts()
  await Promise.all([getSessionList(), getAgentList(), usageRef.value?.getUsage()])
  initialized = true
})

/** 再次激活：从会话页等返回时，刷新首页数据 */
onActivated(() => {
  if (!initialized) {
    return
  }
  getSessionList() // 刷新最近会话，同时影响常用 Agent 的排序
  getAgentList() // 刷新当前可用的 Agent
  quickEntryListRef.value?.getResourceCounts() // 刷新快捷入口上「我的 x 个」资源数量
  usageRef.value?.getUsage() // 刷新使用概览
})
</script>

<style lang="scss" scoped>
// 各卡片由子组件渲染，统一卡片外观
:deep(.ai-home-card) {
  background-color: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
}

// 顶部两栏各自作为容器：栏内按栏的实际宽度排布，侧边菜单展开、收起都能正确响应
.ai-home__col {
  container-type: inline-size;
}

// 顶部两栏的卡片：等高，内边距随栏宽收窄
:deep(.ai-home-panel) {
  height: 100%;
  padding: 16px;
}

@container (width < 440px) {
  :deep(.ai-home-panel) {
    padding: 12px 8px;
  }
}
</style>
