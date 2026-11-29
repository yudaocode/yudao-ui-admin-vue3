<template>
  <div class="ai-home">
    <AiHomeHero @new="handleNewSession">
      <template #sessions>
        <AiHomeRecentSessions
          :sessions="recentSessions"
          :total="sessionList.length"
          :loading="sessionLoading"
          @new="handleNewSession"
          @more="openSessionPage()"
          @open-session="openSession"
        />
      </template>
      <template #agents>
        <AiHomeCommonAgents
          :agents="commonAgents"
          :loading="agentLoading"
          :last-session="lastSession"
          @open-agent="openAgent"
        />
      </template>
    </AiHomeHero>

    <AiHomeQuickEntries ref="quickEntriesRef" />

    <AiHomeUsage ref="usageRef" />
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { SessionApi, Session } from '@/api/ai/session'
import { AgentApi, Agent } from '@/api/ai/agent'
import AiHomeHero from './components/AiHomeHero.vue'
import AiHomeRecentSessions from './components/AiHomeRecentSessions.vue'
import AiHomeCommonAgents from './components/AiHomeCommonAgents.vue'
import AiHomeQuickEntries from './components/AiHomeQuickEntries.vue'
import AiHomeUsage from './components/AiHomeUsage.vue'

// TODO DONE @AI：按照项目的习惯，应该要拆分成多个小组件，拼接吧。（已拆为 components 下开始区、继续会话、常用 Agent、快捷入口、使用概览五个组件，公共方法放 utils.ts）
// TODO @芋艿：待评审；
/** AI 首页 */
defineOptions({ name: 'AiHome' })

const { push } = useRouter() // 路由
const tagsViewStore = useTagsViewStore() // 标签页

// TODO @AI：可以搞成 name 么？更符合项目的风格；
const SESSION_PATH = '/ai/session' // Agent 会话页
const RECENT_SESSION_SIZE = 5 // 最近会话的展示条数
const COMMON_AGENT_SIZE = 6 // 常用 Agent 的展示个数

const quickEntriesRef = ref<InstanceType<typeof AiHomeQuickEntries>>() // 快捷入口
const usageRef = ref<InstanceType<typeof AiHomeUsage>>() // 使用概览

// ==================== 会话 ====================

const sessionLoading = ref(true) // 会话的加载中
const sessionList = ref<Session[]>([]) // 我的全部会话

/** 最近会话：按最近活跃时间倒序 */
const recentSessions = computed(() =>
  [...sessionList.value]
    .sort((a, b) => dayjs(b.updateTime).valueOf() - dayjs(a.updateTime).valueOf())
    .slice(0, RECENT_SESSION_SIZE)
)
const lastSession = computed<Session | undefined>(() => recentSessions.value[0]) // 最后一条会话

/** 加载我的会话 */
const getSessionList = async () => {
  try {
    sessionList.value = await SessionApi.getSessionMyList()
  } catch {
    sessionList.value = []
  } finally {
    sessionLoading.value = false
  }
}

type SessionAction = { type: 'new' } | { type: 'session' | 'agent'; id: number } // 会话页的首页动作
const SESSION_ACTION_STATE_KEY = 'aiSessionHomeAction' // 路由 state 的 Key，与会话页保持一致

/**
 * 进入会话页：复用已打开的会话标签（标签与页面缓存按完整路径区分），避免重复创建会话页；
 * 动作放在路由 state，会话页取出后即清除，正常切回标签不会重复执行
 */
const openSessionPage = (action?: SessionAction) => {
  const views = tagsViewStore.getVisitedViews.filter((item) => item.path === SESSION_PATH)
  const view = views.find((item) => item.fullPath === SESSION_PATH) || views[0]
  push({
    path: SESSION_PATH,
    query: view?.query,
    hash: view?.hash,
    // TODO @AI：这个 state 啥作用，感觉必要性不大呀。
    state: action ? { [SESSION_ACTION_STATE_KEY]: action } : undefined
  })
}

/** 新建会话：进入会话页的新会话空白页 */
const handleNewSession = () => {
  openSessionPage({ type: 'new' })
}

/** 继续会话 */
const openSession = (session: Session) => {
  openSessionPage({ type: 'session', id: session.id })
}

// ==================== 常用 Agent ====================

const agentLoading = ref(true) // Agent 的加载中
const agentList = ref<Agent[]>([]) // 当前可用的 Agent

/** 常用 Agent：先按最近会话用过的顺序，不足时用可用列表补齐；只包含当前可用的 Agent */
const commonAgents = computed(() => {
  const result: Agent[] = []
  const add = (agent?: Agent) => {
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
    agentList.value = await AgentApi.getAgentSimpleList()
  } catch {
    agentList.value = []
  } finally {
    agentLoading.value = false
  }
}

/** 从 Agent 开始新会话 */
const openAgent = (agentId: number) => {
  openSessionPage({ type: 'agent', id: agentId })
}

// ==================== 初始化 ====================

let initialized = false // 是否已完成首次加载

/** 初始化 */
onMounted(async () => {
  quickEntriesRef.value?.getResourceCounts()
  await Promise.all([getSessionList(), getAgentList(), usageRef.value?.getUsage()])
  initialized = true
})

/** 再次激活：从会话页等返回时，刷新会话、Agent、资源数量与使用概览 */
onActivated(() => {
  if (!initialized) {
    return
  }
  // TODO @AI：方法注释；
  getSessionList()
  // TODO @AI：方法注释；
  getAgentList()
  // TODO @AI：方法注释；
  quickEntriesRef.value?.getResourceCounts()
  usageRef.value?.getUsage()
})
</script>

<style lang="scss" scoped>
// 各卡片由子组件渲染，统一卡片外观
:deep(.ai-home-card) {
  background-color: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
}
</style>
