<!-- TODO @AI：AgentList，更符合项目的风格？ -->
<template>
  <!-- 从 Agent 新建：常用 Agent，选择后进入该 Agent 的新会话 -->
  <!-- TODO @AI：最外层的框框是不是不用噢？只要里面的 2 个；因为yudao你好；和新建对话，有点重复了；可以把【Agent 市场】换成新建会话？因为本身首页已经有 市场了。重复了； -->
  <div class="ai-home-panel">
    <div class="mb-12px flex items-center">
      <span class="text-15px font-600 text-[var(--el-text-color-primary)]">从 Agent 新建</span>
      <span
        class="ml-12px hidden min-w-0 truncate text-12px text-[var(--el-text-color-secondary)] sm:inline"
      >
        选择后开始新会话
      </span>
      <el-link
        type="primary"
        :underline="false"
        class="ml-auto shrink-0"
        @click="push('/ai/agent/market')"
      >
        Agent 市场 <Icon icon="ep:arrow-right" :size="12" />
      </el-link>
    </div>
    <div v-loading="loading" class="min-h-80px">
      <div v-if="agents.length > 0" class="ai-home-agent-grid grid gap-12px">
        <div
          v-for="(agent, index) in agents"
          :key="agent.id"
          class="ai-home-agent flex cursor-pointer items-center gap-10px rounded-8px px-12px py-14px"
          :class="{ 'is-last': isLastAgent(agent, index) }"
          @click="emit('open-agent', agent.id!)"
        >
          <el-avatar
            :size="36"
            :src="agent.avatar || undefined"
            :style="getAvatarStyle(agent.id, agent.avatar)"
            class="shrink-0 !text-15px font-600"
          >
            {{ getFirstChar(agent.name) }}
          </el-avatar>
          <div class="min-w-0 flex-1">
            <div class="truncate text-14px font-500 text-[var(--el-text-color-primary)]">
              {{ agent.name }}
            </div>
            <div
              v-if="isLastAgent(agent, index)"
              class="mt-4px truncate text-12px text-[var(--el-color-primary)]"
            >
              上次使用 · {{ formatRecentTime(lastSession?.updateTime) }}
            </div>
            <div v-else class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
              {{ agent.description || '选择后开始新会话' }}
            </div>
          </div>
          <el-button
            type="primary"
            size="small"
            plain
            :aria-label="`从 ${agent.name} 新建会话`"
            class="shrink-0"
            @click.stop="emit('open-agent', agent.id!)"
          >
            <Icon icon="ep:plus" class="mr-2px" :size="12" /> 新建
          </el-button>
        </div>
      </div>
      <el-empty
        v-else-if="!loading"
        :image-size="48"
        description="暂无可用的 Agent，可以去 Agent 市场看看，或创建自己的 Agent"
        class="!p-0"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Session } from '@/api/ai/session'
import { Agent } from '@/api/ai/agent'
import { formatRecentTime, getAvatarStyle, getFirstChar } from '../utils'

/** AI 首页：从常用 Agent 新建会话 */
defineOptions({ name: 'AiHomeCommonAgents' })

const props = defineProps<{
  agents: Agent[] // 常用 Agent
  loading: boolean // Agent 的加载中
  lastSession?: Session // 最后一条会话
}>()
const emit = defineEmits<{
  'open-agent': [agentId: number] // 从 Agent 新建会话
}>()

const { push } = useRouter() // 路由

/** 是否为上次会话使用的 Agent：常用排序以最近会话优先，只可能是第一个 */
const isLastAgent = (agent: Agent, index: number) =>
  index === 0 && !!props.lastSession && agent.id === props.lastSession.agentId
</script>

<style lang="scss" scoped>
// 列数按所在栏的实际宽度：较窄时 1 列，足够宽才 2 列，最多 2 列
.ai-home-agent-grid {
  grid-template-columns: minmax(0, 1fr);
}

@container (width >= 520px) {
  .ai-home-agent-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.ai-home-agent {
  background-color: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-light);
  transition:
    border-color 0.2s,
    background-color 0.2s;

  &.is-last,
  &:hover {
    background-color: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary-light-5);
  }
}
</style>
