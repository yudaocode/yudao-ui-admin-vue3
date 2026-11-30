<!-- AI 会话消息的计划进度：展示本条回复里最新一份 todo_write 清单 -->
<template>
  <div class="session-todo my-6px rounded-8px px-14px py-10px">
    <div class="mb-6px flex items-center text-13px text-[var(--el-text-color-secondary)]">
      <Icon icon="ep:list" :size="13" class="mr-4px" />
      计划
      <span class="ml-6px">{{ completedCount }}/{{ todos.length }}</span>
    </div>
    <ul class="m-0 list-none p-0">
      <li
        v-for="(todo, index) in todos"
        :key="index"
        class="flex items-start gap-6px py-2px text-13px leading-[1.7]"
        :class="{
          'text-[var(--el-text-color-placeholder)] line-through': todo.status === 'completed',
          'text-[var(--el-color-primary)]': todo.status === 'in_progress',
          'text-[var(--el-text-color-regular)]': todo.status === 'pending'
        }"
      >
        <Icon :icon="getIcon(todo.status)" :size="13" class="mt-5px flex-shrink-0" />
        <span>{{
          todo.status === 'in_progress' && todo.activeForm ? todo.activeForm : todo.content
        }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { SessionMessageTodo } from '@/api/ai1/session/message'

defineOptions({ name: 'AiSessionMessageTodo' })

const props = defineProps<{
  todos: SessionMessageTodo[] // 计划清单
}>()

/** 已完成数 */
const completedCount = computed(
  () => props.todos.filter((todo) => todo.status === 'completed').length
)

/** 状态图标 */
const getIcon = (status: SessionMessageTodo['status']) => {
  switch (status) {
    case 'completed':
      return 'ep:circle-check'
    case 'in_progress':
      return 'ep:loading'
    default:
      return 'ep:remove'
  }
}
</script>

<style scoped>
.session-todo {
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
}
</style>
