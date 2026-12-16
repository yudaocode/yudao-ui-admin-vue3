<!-- AI Agent 编排台的资源卡片：标题、已选数量、开关，卡片内容由默认插槽给出 -->
<template>
  <div class="border border-[var(--el-border-color-lighter)] rounded-8px border-solid p-12px">
    <div class="mb-6px flex items-center gap-8px">
      <Icon :icon="icon" class="flex-shrink-0 text-[var(--el-color-primary)]" />
      <span class="truncate font-bold">{{ title }}</span>
      <el-tag v-if="count" size="small" round>{{ count }}</el-tag>
      <div class="flex-1"></div>
      <el-switch v-if="switchable" v-model="enabled" :aria-label="`启用${title}`" />
    </div>
    <div class="mb-8px text-12px text-[var(--el-text-color-secondary)]">{{ description }}</div>
    <slot></slot>
  </div>
</template>
<script setup lang="ts">
/** AI Agent 编排台的资源卡片 */
defineOptions({ name: 'AiAgentResourceCard' })

withDefaults(
  defineProps<{
    title: string // 标题
    description: string // 说明
    icon: string // 图标
    count?: number // 已选数量，为 0 或为空时不展示
    switchable?: boolean // 是否带开关
  }>(),
  {
    count: undefined,
    switchable: true
  }
)

const enabled = defineModel<boolean>('enabled') // 是否启用
</script>
