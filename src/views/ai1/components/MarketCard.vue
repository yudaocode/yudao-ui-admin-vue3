<!-- AI 市场卡片：Agent、Skill、MCP、知识库市场共用；各区块固定高度，名称、简介长短不同时卡片仍等高 -->
<!-- TODO @AI：是不是类似别的组件？应该有自己的目录？TokenUsage 可能也是噢； -->
<template>
  <el-card shadow="hover" class="h-full" :body-style="{ padding: '16px' }">
    <!-- 图标 + 名称 + 次要信息 -->
    <div class="flex items-center gap-12px">
      <el-avatar
        :size="40"
        shape="square"
        :src="avatar || undefined"
        class="flex-shrink-0 !bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]"
      >
        <Icon :icon="icon" :size="20" />
      </el-avatar>
      <div class="min-w-0 flex-1">
        <div class="truncate text-15px font-600 leading-22px" :title="title">{{ title }}</div>
        <div
          class="mt-2px h-20px flex items-center gap-8px overflow-hidden whitespace-nowrap text-12px text-[var(--el-text-color-secondary)]"
        >
          <slot name="meta"></slot>
        </div>
      </div>
    </div>
    <!-- 简介：固定两行，超出省略 -->
    <div
      class="mt-12px h-40px line-clamp-2 break-all text-13px leading-20px"
      :class="
        description
          ? 'text-[var(--el-text-color-regular)]'
          : 'text-[var(--el-text-color-placeholder)]'
      "
      :title="description"
    >
      {{ description || '暂无描述' }}
    </div>
    <!-- 操作 -->
    <div
      class="mt-12px flex items-center justify-end border-t border-t-solid border-t-[var(--el-border-color-lighter)] pt-10px"
    >
      <slot name="actions"></slot>
    </div>
  </el-card>
</template>
<script setup lang="ts">
/** AI 市场卡片 */
defineOptions({ name: 'AiMarketCard' })

defineProps<{
  title?: string // 名称
  description?: string // 简介
  icon: string // 图标：没有头像或头像加载失败时展示
  avatar?: string // 头像：Agent 用户上传的头像
}>()
</script>
