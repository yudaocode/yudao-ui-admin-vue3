<!-- 问卷检查：列出问题并定位到题目或逻辑 -->
<script lang="ts" setup>
import type { SurveyCheckItem } from '@/views/survey/components/schema'

import { SurveyCheckTargetEnum } from '@/utils/constants'

import { useDesigner } from '../composables/use-designer'
import { getCheckItemTip } from '../utils'

defineOptions({ name: 'SurveyDesignerCheckPanel' })

const { check, checkItems, checkStatus, locateIntro, locateRule, logicRules, questionMap, select } =
  useDesigner()

const items = computed(() =>
  [...checkItems.value].sort((a, b) => Number(a.level === 'WARN') - Number(b.level === 'WARN'))
) // 错误在前，同级保持题目顺序
const emptyText = computed(() => {
  switch (checkStatus.value) {
    case 'checking':
      return '正在检查'
    case 'failed':
      return '检查失败，请重试'
    case 'pending':
      return '待检查'
    default:
      return '没有发现问题'
  }
})

/** 规则是否仍然存在 */
function hasRule(ruleId?: string) {
  return !!ruleId && logicRules.value.some((rule) => rule.id === ruleId)
}

/** 是否可以在设计器内定位；检查之后，题目或规则可能已被删除 */
function isLocatable({ questionKey, ruleId, target }: SurveyCheckItem) {
  return (
    hasRule(ruleId) ||
    questionMap.value.has(questionKey ?? '') ||
    target === SurveyCheckTargetEnum.SURVEY
  )
}

/** 定位问题 */
function handleLocate({ questionKey, ruleId, target }: SurveyCheckItem) {
  if (ruleId && hasRule(ruleId)) {
    locateRule(ruleId)
  } else if (questionKey && questionMap.value.has(questionKey)) {
    select(questionKey, true)
  } else if (target === SurveyCheckTargetEnum.SURVEY) {
    locateIntro()
  }
}
</script>

<template>
  <div>
    <div class="mb-8px flex items-center justify-between text-12px">
      <span class="text-[var(--el-text-color-secondary)]">
        {{ checkStatus === 'pending' ? '待检查，保存草稿后更新结果' : '保存草稿后自动检查' }}
      </span>
      <ElButton link type="primary" :loading="checkStatus === 'checking'" @click="check()">
        重新检查
      </ElButton>
    </div>
    <ElAlert
      v-if="checkStatus === 'failed' && items.length > 0"
      title="检查失败，以下可能不是最新结果"
      type="warning"
      :closable="false"
    />
    <ElEmpty v-if="items.length === 0" :image-size="80" :description="emptyText" />
    <button
      v-for="(item, index) in items"
      :key="`${item.code}-${item.questionKey ?? item.ruleId ?? ''}-${index}`"
      type="button"
      class="w-full flex gap-6px border-0 border-b border-[var(--el-border-color-lighter)] border-solid bg-transparent p-8px text-left text-13px text-[var(--el-text-color-regular)] leading-20px enabled:cursor-pointer enabled:hover:bg-[var(--el-fill-color-light)]"
      :disabled="!isLocatable(item)"
      @click="handleLocate(item)"
    >
      <Icon
        :icon="item.level === 'ERROR' ? 'ep:circle-close-filled' : 'ep:warning-filled'"
        :color="item.level === 'ERROR' ? 'var(--el-color-danger)' : 'var(--el-color-warning)'"
        class="mt-2px flex-none"
      />
      <span class="min-w-0">
        {{ item.message }}
        <span class="text-[var(--el-text-color-secondary)]">{{ getCheckItemTip(item) }}</span>
      </span>
    </button>
    <div
      v-if="items.some((item) => item.level === 'ERROR')"
      class="mt-8px text-12px text-[var(--el-text-color-secondary)]"
    >
      有错误时可以保存，但不能发布。
    </div>
  </div>
</template>
