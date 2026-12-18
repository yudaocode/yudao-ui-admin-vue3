<!-- 交易对照卡片 -->
<script lang="ts" setup>
import { toNumber } from 'lodash-es'

import { calculateRelativeRate } from '@/utils'

defineOptions({ name: 'ComparisonCard' })

const props = withDefaults(
  defineProps<{
    title?: string
    tag?: string
    prefix?: string
    value?: number
    reference?: number
    decimals?: number
  }>(),
  {
    title: '',
    tag: '',
    prefix: '',
    value: 0,
    reference: 0,
    decimals: 0
  }
)

const percent = computed(() =>
  calculateRelativeRate(props.value as number, props.reference as number)
) // 环比
</script>

<template>
  <div class="flex flex-col gap-2 bg-[var(--el-bg-color-overlay)] p-6">
    <div class="flex items-center justify-between text-gray-500">
      <span>{{ title }}</span>
      <el-tag>{{ tag }}</el-tag>
    </div>
    <div class="flex flex-row items-baseline justify-between">
      <CountTo :prefix="prefix" :end-val="value" :decimals="decimals" class="text-3xl" />
      <span :class="toNumber(percent) > 0 ? 'text-red-500' : 'text-green-500'">
        {{ Math.abs(toNumber(percent)) }}%
        <Icon :icon="toNumber(percent) > 0 ? 'ep:caret-top' : 'ep:caret-bottom'" class="!text-sm" />
      </span>
    </div>
    <el-divider class="mb-1! mt-2!" />
    <div class="flex flex-row items-center justify-between text-sm">
      <span class="text-gray-500">昨日数据</span>
      <span>{{ prefix || '' }}{{ reference }}</span>
    </div>
  </div>
</template>
