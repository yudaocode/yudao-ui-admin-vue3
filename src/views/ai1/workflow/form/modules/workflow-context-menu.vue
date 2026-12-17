<!-- AI 工作流：画布右键菜单。位置相对画布容器；点击菜单外、按 Esc 关闭 -->
<script setup lang="ts">
import { onClickOutside, useEventListener } from '@vueuse/core'

defineOptions({ name: 'AiWorkflowContextMenu' })

/** 菜单项 */
export interface WorkflowContextMenuItem {
  key: string // 菜单标识，选中时回传
  label: string // 菜单名称
  icon: string // 图标
  disabled?: boolean // 是否禁用
  danger?: boolean // 危险操作：删除
  divided?: boolean // 上方加分隔线
}

defineProps<{
  x: number // 相对画布容器的横坐标
  y: number // 相对画布容器的纵坐标
  items: WorkflowContextMenuItem[] // 菜单项
}>()

const emit = defineEmits<{
  select: [key: string]
  close: []
}>()

const menuRef = ref<HTMLElement>()

/** 按 Esc 关闭菜单 */
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    emit('close')
  }
}

onClickOutside(menuRef, () => emit('close'))
useEventListener(window, 'keydown', handleKeydown)
</script>

<template>
  <div
    ref="menuRef"
    class="absolute z-30 min-w-148px border border-solid border-[var(--el-border-color-light)] rounded-6px bg-[var(--el-bg-color-overlay)] py-4px shadow-[var(--el-box-shadow-light)]"
    :style="{ left: `${x}px`, top: `${y}px` }"
    role="menu"
    data-testid="workflow-context-menu"
    @contextmenu.prevent
  >
    <template v-for="item in items" :key="item.key">
      <div
        v-if="item.divided"
        class="my-4px border-t border-t-solid border-[var(--el-border-color-lighter)]"
      ></div>
      <button
        type="button"
        role="menuitem"
        class="w-full flex cursor-pointer items-center gap-8px border-none bg-transparent px-12px py-6px text-left text-13px disabled:cursor-not-allowed hover:bg-[var(--el-fill-color-light)] disabled:opacity-40 focus-visible:bg-[var(--el-fill-color-light)] focus-visible:outline-none"
        :class="
          item.danger ? 'text-[var(--el-color-danger)]' : 'text-[var(--el-text-color-primary)]'
        "
        :disabled="item.disabled"
        :data-testid="`workflow-context-menu-${item.key}`"
        @click="emit('select', item.key)"
      >
        <Icon :icon="item.icon" :size="14" />
        <span>{{ item.label }}</span>
      </button>
    </template>
  </div>
</template>
