<script lang="ts" setup>
defineOptions({ name: 'ErpSummaryCard' })

withDefaults(
  defineProps<{
    title?: string
    value?: number
  }>(),
  {
    title: '',
    value: 0
  }
)
</script>

<template>
  <div class="flex flex-col gap-2 bg-[var(--el-bg-color-overlay)] p-6">
    <div class="flex items-center justify-between text-gray-500">
      <span>{{ title }}</span>
    </div>
    <div class="flex flex-row items-baseline justify-between">
      <CountTo prefix="￥" :end-val="value" :decimals="2" :duration="500" class="text-3xl" />
    </div>
  </div>
</template>
