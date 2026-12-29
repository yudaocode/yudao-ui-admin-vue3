<!-- 等级区间编辑：下限含、上限不含 -->
<script lang="ts" setup>
import type { SurveyEvaluationLevel } from '@/api/survey/types'

import { createSurveyKey } from '@/views/survey/components/schema'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyEvaluationLevels' })
const levels = defineModel<SurveyEvaluationLevel[]>({ required: true })

const DEFAULT_STEP = 10 // 新增等级与上一级的下限间隔

const { readonly } = useSettingContext()

const connectable = computed(() =>
  levels.value.some((item, index) => item.max !== (levels.value[index + 1]?.min ?? null))
)

/** 添加等级，从上一级的上限开始 */
function handleAdd() {
  const last = levels.value[levels.value.length - 1]
  const min = last ? (last.max ?? last.min + DEFAULT_STEP) : 0
  if (last) {
    last.max = min
  }
  levels.value.push({
    key: createSurveyKey('l_'),
    name: '',
    min,
    max: null,
    description: ''
  })
}

/** 按下限排序并衔接区间，末级不设上限 */
function handleConnect() {
  const list = [...levels.value].sort((a, b) => a.min - b.min)
  levels.value = list.map((item, index) => ({ ...item, max: list[index + 1]?.min ?? null }))
}
</script>

<template>
  <div>
    <ElTable :data="levels" row-key="key" size="small" empty-text="未设置等级，只显示得分">
      <ElTableColumn label="等级名称" width="170">
        <template #default="{ row }">
          <ElInput
            v-model="row.name"
            :disabled="readonly"
            maxlength="30"
            placeholder="如「良好」"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="下限（含）" width="130">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.min"
            :disabled="readonly"
            :precision="2"
            :controls="false"
            :value-on-clear="0"
            class="!w-full"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="上限（不含）" width="130">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.max"
            :disabled="readonly"
            :precision="2"
            :controls="false"
            :value-on-clear="null"
            placeholder="不限"
            class="!w-full"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="评语" min-width="220">
        <template #default="{ row }">
          <ElInput
            v-model="row.description"
            :disabled="readonly"
            maxlength="500"
            placeholder="展示在结果页"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="!readonly" label="操作" width="70">
        <template #default="{ $index }">
          <ElButton link type="danger" @click="levels.splice($index, 1)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <div v-if="!readonly" class="mt-8px">
      <ElButton size="small" @click="handleAdd">添加等级</ElButton>
      <ElButton
        size="small"
        :disabled="!connectable"
        title="按下限排序，并让每一级的上限等于下一级的下限"
        @click="handleConnect"
      >
        自动衔接区间
      </ElButton>
    </div>
  </div>
</template>
