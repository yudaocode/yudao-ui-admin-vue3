<!-- AI 会话消息的任务进度：展示本条回复里最新一份 todo_write 清单 -->
<!-- TODO @AI：感觉要换成 task？ -->
<template>
  <div class="session-todo my-6px rounded-8px px-14px py-10px">
    <div class="mb-6px flex items-center text-13px text-[var(--el-text-color-secondary)]">
      <Icon icon="ep:list" :size="13" class="mr-4px" />
      任务
      <span class="ml-6px">{{ completedCount }}/{{ todos.length }}</span>
    </div>
    <ul class="m-0 list-none p-0">
      <li
        v-for="(todo, index) in todos"
        :key="index"
        class="flex items-start gap-6px py-2px text-13px leading-[1.7]"
        :class="{
          'text-[var(--el-text-color-placeholder)] line-through':
            todo.status === AiSessionMessageTodoStatusEnum.COMPLETED,
          'text-[var(--el-color-primary)]':
            todo.status === AiSessionMessageTodoStatusEnum.IN_PROGRESS,
          'text-[var(--el-text-color-regular)]':
            todo.status === AiSessionMessageTodoStatusEnum.PENDING
        }"
      >
        <Icon :icon="getIcon(todo.status)" :size="13" class="mt-5px flex-shrink-0" />
        <span>{{
          todo.status === AiSessionMessageTodoStatusEnum.IN_PROGRESS && todo.activeForm
            ? todo.activeForm
            : todo.content
        }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { SessionMessageTodo } from '@/api/ai1/session/message'
import { AiSessionMessageTodoStatusEnum } from '@/views/ai1/utils/constants'

defineOptions({ name: 'AiSessionMessageTodo' })

const props = defineProps<{
  todos: SessionMessageTodo[] // 任务清单
}>()

/** 已完成数 */
const completedCount = computed(
  () =>
    props.todos.filter((todo) => todo.status === AiSessionMessageTodoStatusEnum.COMPLETED).length
)

/** 状态图标 */
const getIcon = (status: SessionMessageTodo['status']) => {
  switch (status) {
    case AiSessionMessageTodoStatusEnum.COMPLETED:
      return 'ep:circle-check'
    case AiSessionMessageTodoStatusEnum.IN_PROGRESS:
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
