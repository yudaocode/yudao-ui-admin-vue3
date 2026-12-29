<!-- 问卷首页区块：统一标题、加载、失败重试与空状态 -->
<script lang="ts" setup>
// TODO @AI：按照风格，是不是前缀都要去掉噢；
defineOptions({ name: 'SurveyHomePanel' })

withDefaults(
  defineProps<{
    title: string
    loading?: boolean
    failed?: boolean // 加载失败时只在本区块提示，不影响其它区块
    empty?: boolean
    emptyText?: string
  }>(),
  {
    loading: false,
    failed: false,
    empty: false,
    emptyText: '暂无数据'
  }
)
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <ElCard shadow="never" class="h-full">
    <template #header>
      <div class="flex min-h-24px items-center justify-between gap-12px">
        <span class="text-15px font-600">{{ title }}</span>
        <slot name="extra"></slot>
      </div>
    </template>
    <div v-loading="loading" class="min-h-120px">
      <div v-if="failed" class="h-120px flex flex-col items-center justify-center gap-10px">
        <span class="text-13px text-[var(--el-text-color-secondary)]">加载失败</span>
        <ElButton size="small" @click="emit('retry')">重试</ElButton>
      </div>
      <ElEmpty v-else-if="empty && !loading" :description="emptyText" :image-size="72">
        <slot name="empty"></slot>
      </ElEmpty>
      <slot v-else></slot>
    </div>
  </ElCard>
</template>
