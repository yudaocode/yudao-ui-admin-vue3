<!-- 交易统计值组件 -->
<script lang="ts" setup>
import { toNumber } from 'lodash-es'

defineOptions({ name: 'TradeStatisticValue' })

withDefaults(
  defineProps<{
    tooltip?: string
    title?: string
    prefix?: string
    value?: number
    decimals?: number
    percent?: number | string
  }>(),
  {
    tooltip: '',
    title: '',
    prefix: '',
    value: 0,
    decimals: 0,
    percent: 0
  }
)
</script>

<template>
  <div class="flex flex-col gap-2 bg-[var(--el-bg-color-overlay)] p-6">
    <div class="flex items-center justify-between text-gray-500">
      <span>{{ title }}</span>
      <el-tooltip :content="tooltip" placement="top-start" v-if="tooltip">
        <Icon icon="ep:warning" />
      </el-tooltip>
    </div>
    <div class="mb-4 text-3xl">
      <CountTo :prefix="prefix" :end-val="value" :decimals="decimals" />
    </div>
    <div class="flex flex-row gap-1 text-sm">
      <span class="text-gray-500">环比</span>
      <span :class="toNumber(percent) > 0 ? 'text-red-500' : 'text-green-500'">
        {{ Math.abs(toNumber(percent)) }}%
        <Icon :icon="toNumber(percent) > 0 ? 'ep:caret-top' : 'ep:caret-bottom'" class="!text-sm" />
      </span>
    </div>
  </div>
</template>
