<!-- AI 会话列表：置顶、今天、昨天、7 天内、30 天内、更早月份分组，标题下标出所属 Agent -->
<script setup lang="ts">
import type { AiSessionRespVO } from '@/api/ai1/session'

import dayjs from 'dayjs'

import { formatDate } from '@/utils/date'

defineOptions({ name: 'AiSessionList' })

const props = defineProps<{
  sessionList: AiSessionRespVO[] // 会话列表（我的全部会话）
  loading: boolean // 会话列表加载中
  activeId?: number // 当前选中的会话编号
  fullscreen: boolean // 是否全屏
}>()

const emit = defineEmits<{
  create: [] // 新会话
  select: [session: AiSessionRespVO] // 选中会话
  rename: [session: AiSessionRespVO, title: string] // 修改会话标题
  pin: [session: AiSessionRespVO] // 置顶、取消置顶
  delete: [session: AiSessionRespVO] // 删除会话
  'toggle-fullscreen': [] // 切换全屏
}>()

// ==================== 分组 ====================

interface SessionGroup {
  key: string
  label: string
  list: AiSessionRespVO[]
}

/** 分组：置顶在最前，其余按创建时间的自然日划分，7 天与 30 天都含今天，每条会话只出现一次，更早的按年月倒序，空组隐藏 */
const groups = computed<SessionGroup[]>(() => {
  const today = dayjs().startOf('day')
  const pinned: AiSessionRespVO[] = []
  const todayList: AiSessionRespVO[] = []
  const yesterdayList: AiSessionRespVO[] = []
  const weekList: AiSessionRespVO[] = []
  const monthList: AiSessionRespVO[] = []
  const monthMap = new Map<string, AiSessionRespVO[]>()
  // 按最近活跃倒序
  const sorted = [...props.sessionList].sort(
    (a, b) =>
      dayjs(b.updateTime || b.createTime).valueOf() - dayjs(a.updateTime || a.createTime).valueOf()
  )
  for (const item of sorted) {
    if (item.pinned) {
      pinned.push(item)
      continue
    }
    const day = dayjs(item.createTime).startOf('day')
    const diff = today.diff(day, 'day')
    if (diff <= 0) {
      todayList.push(item)
    } else if (diff === 1) {
      yesterdayList.push(item)
    } else if (diff < 7) {
      weekList.push(item)
    } else if (diff < 30) {
      monthList.push(item)
    } else {
      const key = formatDate(item.createTime, 'YYYY 年 M 月')
      monthMap.set(key, [...(monthMap.get(key) || []), item])
    }
  }
  const result: SessionGroup[] = [
    { key: 'pinned', label: '置顶', list: pinned },
    { key: 'today', label: '今天', list: todayList },
    { key: 'yesterday', label: '昨天', list: yesterdayList },
    { key: 'week', label: '7 天内', list: weekList },
    { key: 'month', label: '30 天内', list: monthList },
    ...[...monthMap.entries()].map(([label, list]) => ({ key: label, label, list }))
  ]
  return result.filter((group) => group.list.length > 0)
})

// ==================== 标题编辑 ====================

const editingId = ref<number>() // 正在编辑标题的会话编号
const editingTitle = ref('')
const titleInputRef = ref()

/** 记录标题输入框 */
function setTitleInputRef(el: any) {
  titleInputRef.value = el
}

/** 编辑标题 */
async function startEditTitle(session: AiSessionRespVO) {
  editingId.value = session.id
  editingTitle.value = session.title
  await nextTick()
  titleInputRef.value?.focus()
}

/** 保存标题 */
function saveTitle(session: AiSessionRespVO) {
  if (editingId.value !== session.id) {
    return
  }
  const title = editingTitle.value.trim()
  cancelEditTitle()
  if (!title || title === session.title) {
    return
  }
  emit('rename', session, title)
}

/** 取消标题编辑 */
function cancelEditTitle() {
  editingId.value = undefined
  editingTitle.value = ''
}
</script>

<template>
  <el-aside
    width="240px"
    class="h-full flex flex-col overflow-hidden border-r border-r-[var(--el-border-color-lighter)] border-r-solid bg-[var(--el-fill-color-light)]"
  >
    <!-- 新会话 -->
    <div class="px-12px pb-8px pt-12px">
      <el-button type="primary" plain class="!w-1/1" @click="emit('create')">
        <Icon icon="ep:plus" class="mr-5px" /> 新会话
      </el-button>
    </div>

    <!-- 会话列表 -->
    <div v-loading="loading" class="min-h-0 flex-1 overflow-y-auto px-8px pb-8px">
      <div v-for="group in groups" :key="group.key">
        <div class="px-8px pb-4px pt-12px text-12px font-500 text-[var(--el-text-color-secondary)]">
          {{ group.label }}
        </div>
        <div
          v-for="item in group.list"
          :key="item.id"
          class="group mb-2px flex cursor-pointer items-center gap-4px rounded-8px px-10px py-6px"
          :class="
            item.id === activeId
              ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
              : 'text-[var(--el-text-color-primary)] hover:bg-[var(--el-fill-color)]'
          "
          tabindex="0"
          :aria-current="item.id === activeId ? 'true' : undefined"
          @click="emit('select', item)"
          @keydown.enter.self="emit('select', item)"
        >
          <!-- 编辑标题 -->
          <el-input
            v-if="editingId === item.id"
            :ref="setTitleInputRef"
            v-model="editingTitle"
            size="small"
            maxlength="50"
            class="flex-1"
            @click.stop
            @keyup.enter="saveTitle(item)"
            @keyup.esc="cancelEditTitle"
            @blur="saveTitle(item)"
          />
          <template v-else>
            <div class="min-w-0 flex-1">
              <div class="truncate text-13px" :title="item.title">{{ item.title }}</div>
              <div
                class="truncate text-11px leading-[1.5] text-[var(--el-text-color-placeholder)]"
                :title="item.agentName"
              >
                {{ item.agentName }}
              </div>
            </div>
            <button
              type="button"
              class="session-item-action"
              :class="item.pinned ? 'text-[var(--el-color-warning)]' : 'is-hover-only'"
              :title="item.pinned ? '取消置顶' : '置顶'"
              :aria-label="item.pinned ? '取消置顶' : '置顶'"
              @click.stop="emit('pin', item)"
            >
              <Icon :icon="item.pinned ? 'ep:star-filled' : 'ep:star'" :size="14" />
            </button>
            <button
              type="button"
              class="session-item-action is-hover-only"
              title="重命名"
              aria-label="重命名"
              @click.stop="startEditTitle(item)"
            >
              <Icon icon="ep:edit-pen" :size="14" />
            </button>
            <button
              type="button"
              class="session-item-action is-hover-only is-danger"
              title="删除"
              aria-label="删除"
              @click.stop="emit('delete', item)"
            >
              <Icon icon="ep:delete" :size="14" />
            </button>
          </template>
        </div>
      </div>
      <el-empty
        v-if="!loading && sessionList.length === 0"
        description="暂无会话"
        :image-size="60"
      />
    </div>

    <!-- 底部：全屏切换 -->
    <div class="flex items-center justify-end px-12px py-8px">
      <el-tooltip :content="fullscreen ? '退出全屏' : '全屏'" placement="top">
        <el-button
          text
          circle
          size="small"
          :aria-label="fullscreen ? '退出全屏' : '全屏'"
          @click="emit('toggle-fullscreen')"
        >
          <Icon :icon="fullscreen ? 'zmdi:fullscreen-exit' : 'zmdi:fullscreen'" :size="16" />
        </el-button>
      </el-tooltip>
    </div>
  </el-aside>
</template>

<style scoped>
/* 列表项动作：悬停或键盘聚焦时才显示 */
.session-item-action {
  display: inline-flex;
  width: 22px;
  height: 22px;
  padding: 0;
  color: var(--el-text-color-secondary);
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 4px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}

.session-item-action:hover {
  color: var(--el-color-primary);
  background: var(--el-fill-color-dark);
}

.session-item-action.is-danger:hover {
  color: var(--el-color-danger);
}

.session-item-action:focus-visible {
  outline: 2px solid var(--el-color-primary-light-5);
}

.session-item-action.is-hover-only {
  display: none;
}

.group:hover .session-item-action.is-hover-only,
.group:focus-within .session-item-action.is-hover-only {
  display: inline-flex;
}
</style>
