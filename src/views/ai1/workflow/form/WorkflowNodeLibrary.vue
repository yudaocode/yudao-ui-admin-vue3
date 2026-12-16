<!-- AI 工作流：节点库浮层。按分组列出可添加的节点，支持搜索；点击添加，或拖拽到画布 -->
<template>
  <div
    class="w-292px flex flex-col overflow-hidden border border-solid border-[var(--el-border-color-light)] rounded-8px bg-[var(--el-bg-color-overlay)] shadow-[var(--el-box-shadow-light)]"
    data-testid="workflow-node-palette"
  >
    <div class="px-12px pt-12px">
      <div class="mb-8px flex items-center justify-between">
        <span class="text-14px font-600">{{ title || '节点库' }}</span>
        <span class="flex items-center gap-8px text-12px text-[var(--el-text-color-secondary)]">
          {{ WORKFLOW_ADDABLE_NODE_TYPES.length }} 个节点
          <el-button link aria-label="关闭节点库" @click="emit('close')">
            <Icon icon="ep:close" />
          </el-button>
        </span>
      </div>
      <el-input
        v-model="keyword"
        placeholder="搜索节点"
        clearable
        data-testid="workflow-node-palette-search"
      >
        <template #prefix><Icon icon="ep:search" /></template>
      </el-input>
      <div
        v-if="loopId"
        class="mt-8px text-12px leading-18px text-[var(--el-color-primary)]"
        data-testid="workflow-node-palette-loop-hint"
      >
        添加到循环 {{ loopId }} 内
      </div>
    </div>

    <el-scrollbar max-height="420px" class="mt-8px">
      <div class="px-12px pb-4px">
        <div v-for="group in visibleGroups" :key="group.key" class="mb-10px">
          <div
            class="mb-6px flex items-center gap-6px text-12px text-[var(--el-text-color-secondary)]"
          >
            <span
              class="inline-block h-6px w-6px rounded-full"
              :style="{ backgroundColor: group.color }"
            ></span>
            {{ group.label }}
          </div>
          <div class="grid grid-cols-2 gap-6px">
            <!-- 原生按钮：支持 Tab 聚焦，Enter、Space 添加 -->
            <el-tooltip
              v-for="type in group.types"
              :key="type"
              :content="getWorkflowNodeMeta(type).description"
              placement="right"
              :show-after="400"
            >
              <button
                type="button"
                class="flex cursor-pointer items-center gap-8px border border-solid border-[var(--el-border-color-lighter)] rounded-6px bg-[var(--el-bg-color)] px-8px py-6px text-left text-13px text-[var(--el-text-color-primary)] disabled:cursor-not-allowed hover:border-[var(--el-color-primary)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-[var(--el-color-primary)]"
                data-testid="workflow-node-palette-item"
                :data-node-type="type"
                :disabled="disabledTypes?.includes(type)"
                :draggable="!disabledTypes?.includes(type)"
                @click="emit('add', type)"
                @dragstart="handleDragStart($event, type)"
              >
                <span
                  class="h-22px w-22px flex shrink-0 items-center justify-center rounded-5px text-white"
                  :style="{ backgroundColor: getWorkflowNodeMeta(type).color }"
                >
                  <Icon :icon="getWorkflowNodeMeta(type).icon" :size="14" />
                </span>
                <span class="truncate">{{ AiWorkflowNodeTypeLabels[type] }}</span>
              </button>
            </el-tooltip>
          </div>
        </div>
        <div
          v-if="visibleGroups.length === 0"
          class="py-24px text-center text-13px text-[var(--el-text-color-secondary)]"
        >
          没有匹配的节点
        </div>
      </div>
    </el-scrollbar>

    <div
      class="border-t border-t-solid border-[var(--el-border-color-lighter)] px-12px py-8px text-12px text-[var(--el-text-color-secondary)]"
    >
      点击或拖拽到画布 · 支持从连接点「+」插入
    </div>
  </div>
</template>

<script setup lang="ts">
import { AiWorkflowNodeTypeLabels } from '@/views/ai1/utils/constants'
import {
  WORKFLOW_ADDABLE_NODE_TYPES,
  WORKFLOW_NODE_DRAG_DATA_TYPE,
  WORKFLOW_NODE_GROUPS,
  getWorkflowNodeMeta
} from '../node/meta'

/** AI 工作流：节点库浮层 */
defineOptions({ name: 'AiWorkflowNodeLibrary' })

defineProps<{
  title?: string // 标题：从连接点插入时为「插入节点」
  loopId?: string // 新节点会放进的循环编号
  disabledTypes?: string[] // 不能添加的节点类型：循环体内不能再放循环
}>()

const emit = defineEmits<{
  add: [type: string]
  close: []
}>()

const keyword = ref('') // 搜索关键字：匹配节点名称、类型、说明

/** 按关键字过滤后的分组；没有匹配节点的分组不展示 */
const visibleGroups = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  return WORKFLOW_NODE_GROUPS.map((group) => ({
    ...group,
    types: group.types.filter(
      (type) =>
        !text ||
        `${AiWorkflowNodeTypeLabels[type]} ${type} ${getWorkflowNodeMeta(type).description}`
          .toLowerCase()
          .includes(text)
    )
  })).filter((group) => group.types.length > 0)
})

/** 开始拖拽：记录节点类型 */
const handleDragStart = (event: DragEvent, type: string) => {
  event.dataTransfer?.setData(WORKFLOW_NODE_DRAG_DATA_TYPE, type)
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
  }
}
</script>
