<script setup lang="ts">
import type { AiSessionRespVO } from '@/api/ai1/session'

import { formatAgentAvatarText, formatHomeRecentTime } from '@/views/ai1/utils/format'

import { getAvatarStyle } from '../utils'

/** AI 首页：继续会话 */
defineOptions({ name: 'AiHomeRecentList' })

defineProps<{
  sessions: AiSessionRespVO[] // 最近会话
  total: number // 我的会话总数
  loading: boolean // 会话的加载中
}>()
const emit = defineEmits<{
  new: [] // 新建会话
  more: [] // 全部会话
  'open-session': [session: AiSessionRespVO] // 继续会话
}>()
</script>

<template>
  <!-- 继续会话：最近会话，最新一条高亮 -->
  <div class="ai-home-card ai-home-panel">
    <div class="mb-12px flex items-center">
      <span class="text-15px font-600 text-[var(--el-text-color-primary)]">继续会话</span>
      <span
        v-if="total > 0"
        class="ml-12px min-w-0 truncate text-12px text-[var(--el-text-color-secondary)]"
      >
        {{
          total > sessions.length
            ? `共 ${total} 个 · 显示最近 ${sessions.length} 个`
            : `共 ${total} 个`
        }}
      </span>
      <el-link type="primary" :underline="false" class="ml-auto shrink-0" @click="emit('more')">
        全部会话 <Icon icon="ep:arrow-right" :size="12" />
      </el-link>
    </div>
    <div v-loading="loading" class="min-h-280px">
      <template v-if="sessions.length > 0">
        <div
          v-for="(session, index) in sessions"
          :key="session.id"
          class="ai-home-session flex cursor-pointer items-center gap-12px rounded-6px px-12px py-10px"
          :class="{ 'is-last': index === 0 }"
          @click="emit('open-session', session)"
        >
          <!-- 第一组：头像与标题，优先可见 -->
          <div class="ai-home-session__main flex min-w-0 flex-1 items-center gap-12px">
            <el-avatar
              :size="34"
              :src="session.agentAvatar || undefined"
              :style="getAvatarStyle(session.agentId, session.agentAvatar)"
              class="shrink-0 !text-14px font-600"
            >
              {{ formatAgentAvatarText(session.agentName) }}
            </el-avatar>
            <div class="min-w-0 flex-1">
              <div class="flex min-w-0 items-center gap-8px">
                <span
                  class="ai-home-session__title truncate text-14px font-500 text-[var(--el-text-color-primary)]"
                >
                  {{ session.title }}
                </span>
                <el-tag v-if="session.pinned" type="warning" size="small" class="shrink-0">
                  置顶
                </el-tag>
              </div>
              <div class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
                {{ session.agentName || '该 Agent 已不存在' }}
              </div>
            </div>
          </div>
          <!-- 第二组：时间、上次与继续；窄栏时换到独立一行 -->
          <div class="ai-home-session__meta flex shrink-0 items-center gap-8px">
            <span class="text-13px text-[var(--el-text-color-secondary)]">
              {{ formatHomeRecentTime(session.updateTime) }}
            </span>
            <el-tag v-if="index === 0" size="small" effect="plain">上次</el-tag>
            <!-- 最新一条用实心按钮，其余用描边按钮 -->
            <el-button
              type="primary"
              size="small"
              :plain="index !== 0"
              :aria-label="`继续会话：${session.title}`"
              class="ai-home-session__action"
              @click.stop="emit('open-session', session)"
            >
              继续
            </el-button>
          </div>
        </div>
      </template>
      <el-empty v-else-if="!loading" :image-size="72" description="还没有会话记录">
        <el-button type="primary" @click="emit('new')">新建会话</el-button>
      </el-empty>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.ai-home-session {
  transition: background-color 0.2s;

  &.is-last {
    background-color: var(--el-color-primary-light-9);
  }

  &:hover {
    background-color: var(--el-fill-color-light);
  }

  &.is-last:hover {
    background-color: var(--el-color-primary-light-8);
  }

  // 置顶标签不把标题挤没：标题至少保留几个字的宽度
  &__title {
    min-width: 3em;
  }
}

// 栏宽不足（手机等）：时间、上次与继续换到第二行，并收窄行内边距与间距
@container (width < 440px) {
  .ai-home-session {
    flex-wrap: wrap;
    row-gap: 6px;
    padding: 8px;
  }

  .ai-home-session__main {
    flex-basis: 100%;
    gap: 8px;
  }

  .ai-home-session__meta {
    flex-basis: 100%;
    flex-wrap: wrap;
    row-gap: 4px;
  }

  .ai-home-session__action {
    margin-left: auto;
  }
}
</style>
