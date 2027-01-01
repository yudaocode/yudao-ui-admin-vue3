<!-- 计分题列表 -->
<script lang="ts" setup>
import type { SurveyEvaluationDimension, SurveyEvaluationItem } from '@/api/survey/types'

import { SurveyEvaluationModeEnum } from '@/utils/constants'

import { useSettingContext } from '../../use-setting-context'
import { EVALUATION_MODES, getEvaluationModes, getScoreTargets } from './evaluation-item'
import SurveyEvaluationItemForm from './evaluation-item-form.vue'

defineOptions({ name: 'SurveyEvaluationItems' })
const props = defineProps<{
  dimensions: SurveyEvaluationDimension[]
  questionKey?: string // 需要定位的计分题
}>()
const items = defineModel<SurveyEvaluationItem[]>({ required: true })

const { questions, readonly } = useSettingContext()

const formRef = ref<InstanceType<typeof SurveyEvaluationItemForm>>()
const scorableQuestions = computed(() =>
  questions.value.filter(({ question }) => getEvaluationModes(question).length > 0)
)

/** 获取题目 */
function getQuestion(key: string) {
  return questions.value.find((item) => item.key === key)
}

/** 题目是否支持计分 */
function isScorable(key: string) {
  return scorableQuestions.value.some((item) => item.key === key)
}

/** 获取计分规则摘要 */
function getSummary(item: SurveyEvaluationItem) {
  const question = getQuestion(item.questionKey)?.question
  if (!question) {
    return '题目已从草稿中删除'
  }
  if (!isScorable(item.questionKey)) {
    return '题目的选项来自系统字典或外部接口，不支持计分，请删除'
  }
  if (item.mode === SurveyEvaluationModeEnum.ALL_CORRECT) {
    return `全部答对得 ${item.fullScore ?? 0} 分`
  }
  const targets = getScoreTargets(question)
  if (targets.length === 0) {
    return `数值 × ${item.factor ?? 1}`
  }
  return targets.map((target) => `${target.label}：${item.scores?.[target.key] ?? 0}`).join('，')
}

/** 保存计分题，按题目替换 */
function handleSubmit(data: SurveyEvaluationItem) {
  const index = items.value.findIndex((item) => item.questionKey === data.questionKey)
  if (index === -1) {
    items.value.push(data)
  } else {
    items.value.splice(index, 1, data)
  }
}
</script>

<template>
  <div class="mb-8px flex items-center gap-12px">
    <span class="text-14px font-600">计分题</span>
    <ElButton
      v-if="!readonly"
      size="small"
      :disabled="items.length >= scorableQuestions.length"
      :title="items.length >= scorableQuestions.length ? '没有更多可以计分的题目' : ''"
      @click="formRef?.open()"
    >
      添加计分题
    </ElButton>
  </div>
  <ElTable
    :data="items"
    row-key="questionKey"
    size="small"
    max-height="360"
    empty-text="还没有计分题"
    :row-class-name="({ row }) => (row.questionKey === props.questionKey ? 'is-located' : '')"
  >
    <ElTableColumn label="题目" min-width="200" show-overflow-tooltip>
      <template #default="{ row }">
        {{ getQuestion(row.questionKey)?.label ?? row.questionKey }}
      </template>
    </ElTableColumn>
    <ElTableColumn label="计分方式" width="130">
      <template #default="{ row }">
        {{ EVALUATION_MODES.find((mode) => mode.value === row.mode)?.label }}
      </template>
    </ElTableColumn>
    <ElTableColumn label="维度" width="120" show-overflow-tooltip>
      <template #default="{ row }">
        {{ dimensions.find((item) => item.key === row.dimensionKey)?.name ?? '仅计入总分' }}
      </template>
    </ElTableColumn>
    <ElTableColumn label="规则" min-width="240" show-overflow-tooltip>
      <template #default="{ row }">{{ getSummary(row) }}</template>
    </ElTableColumn>
    <ElTableColumn v-if="!readonly" label="操作" width="110">
      <template #default="{ row, $index }">
        <ElButton
          link
          type="primary"
          :disabled="!isScorable(row.questionKey)"
          @click="formRef?.open(row)"
        >
          编辑
        </ElButton>
        <ElButton link type="danger" @click="items.splice($index, 1)">删除</ElButton>
      </template>
    </ElTableColumn>
  </ElTable>

  <!-- 弹窗 -->
  <SurveyEvaluationItemForm
    ref="formRef"
    :questions="scorableQuestions"
    :dimensions="dimensions"
    :items="items"
    @submit="handleSubmit"
  />
</template>

<style lang="scss" scoped>
:deep(.is-located) {
  --el-table-tr-bg-color: var(--el-color-warning-light-9);
}
</style>
