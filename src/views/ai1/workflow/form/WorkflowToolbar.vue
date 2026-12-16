<!-- AI 工作流：画布左侧的浮动工具栏。添加节点、定位、适应画布、锁定、撤销、重做、自动排版、全屏 -->
<template>
  <div
    class="flex flex-col gap-2px border border-solid border-[var(--el-border-color-light)] rounded-8px bg-[var(--el-bg-color-overlay)] p-4px shadow-[var(--el-box-shadow-light)]"
    data-testid="workflow-toolbar"
  >
    <template v-for="item in items" :key="item.key">
      <div
        v-if="item.divided"
        class="mx-4px my-2px border-t border-t-solid border-[var(--el-border-color-lighter)]"
      ></div>
      <el-tooltip :content="item.label" placement="right" :show-after="300">
        <!-- 原生按钮：支持 Tab 聚焦，Enter、Space 触发 -->
        <button
          type="button"
          class="h-32px w-32px flex cursor-pointer items-center justify-center border-none rounded-6px bg-transparent text-[var(--el-text-color-regular)] disabled:cursor-not-allowed hover:bg-[var(--el-fill-color)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[var(--el-color-primary)]"
          :class="{
            '!bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]': item.active
          }"
          :aria-label="item.label"
          :aria-pressed="item.active"
          :disabled="item.disabled"
          :data-testid="`workflow-toolbar-${item.key}`"
          @click="emit('action', item.key)"
        >
          <Icon :icon="item.icon" :size="16" />
        </button>
      </el-tooltip>
    </template>
  </div>
</template>

<script setup lang="ts">
/** AI 工作流：画布工具栏 */
defineOptions({ name: 'AiWorkflowToolbar' })

/** 工具栏的操作 */
export type WorkflowToolbarAction =
  'library' | 'locate' | 'fit' | 'lock' | 'undo' | 'redo' | 'layout' | 'fullscreen'

const props = defineProps<{
  libraryOpen?: boolean // 节点库是否打开
  locked?: boolean // 画布是否锁定
  canUndo?: boolean
  canRedo?: boolean
  fullscreen?: boolean // 是否全屏
}>()

const emit = defineEmits<{
  action: [key: WorkflowToolbarAction]
}>()

/** 工具栏按钮：锁定后不能添加节点、撤销、重做、排版 */
const items = computed<
  {
    key: WorkflowToolbarAction
    label: string
    icon: string
    active?: boolean
    disabled?: boolean
    divided?: boolean
  }[]
>(() => [
  {
    key: 'library',
    label: '添加节点',
    icon: 'ep:plus',
    active: props.libraryOpen,
    disabled: props.locked
  },
  {
    key: 'locate',
    label: '定位到选中的节点（没有选中时定位到开始节点）',
    icon: 'ep:aim',
    divided: true
  },
  { key: 'fit', label: '适应画布', icon: 'ep:scale-to-original' },
  {
    key: 'lock',
    label: props.locked ? '解除锁定' : '锁定画布（不能拖动、连线、删除）',
    icon: props.locked ? 'ep:lock' : 'ep:unlock',
    active: props.locked
  },
  {
    key: 'undo',
    label: '撤销（Ctrl / ⌘ + Z）',
    icon: 'ep:refresh-left',
    disabled: !props.canUndo || props.locked,
    divided: true
  },
  {
    key: 'redo',
    label: '重做（Ctrl / ⌘ + Shift + Z）',
    icon: 'ep:refresh-right',
    disabled: !props.canRedo || props.locked
  },
  { key: 'layout', label: '自动排版', icon: 'ep:grid', disabled: props.locked },
  {
    key: 'fullscreen',
    label: props.fullscreen ? '退出全屏' : '全屏',
    icon: props.fullscreen ? 'ep:close-bold' : 'ep:full-screen',
    active: props.fullscreen,
    divided: true
  }
])
</script>
