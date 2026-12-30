<!-- 测评计分：计分题、维度与等级区间 -->
<script lang="ts" setup>
import type { SurveySettingRespVO } from '@/api/survey/survey'
import type { SurveyEvaluationConfig } from '@/api/survey/types'

import { updateSurveyEvaluationSetting } from '@/api/survey/survey'
import {
  createSurveyKey,
  getScoreRange,
  validateScoreLevels
} from '@/views/survey/components/schema'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext, useSettingForm } from '../../use-setting-context'
import SurveyEvaluationItems from './evaluation-items.vue'
import SurveyEvaluationLevels from './evaluation-levels.vue'

defineOptions({ name: 'SurveySettingEvaluation' })
const props = defineProps<{
  questionKey?: string // 需要定位的计分题
}>()

const MAX_DIMENSIONS = 10

const message = useMessage()
const { readonly, save, schema, setting } = useSettingContext()
const { formData, resetForm } = useSettingForm(buildForm)

const content = computed(() => ({ ...schema.value, evaluation: formData.value }))
const range = computed(() => getScoreRange(content.value))
const errors = computed(() => {
  const { dimensions, enabled, items, levels } = formData.value
  if (!enabled) {
    return []
  }
  const result = validateScoreLevels(content.value)
  if (items.length === 0) {
    result.unshift('请至少添加一道计分题')
  }
  if (dimensions.some((item) => !item.name.trim())) {
    result.push('维度名称不能为空')
  }
  if ([...levels, ...dimensions.flatMap((item) => item.levels)].some((item) => !item.name.trim())) {
    result.push('等级名称不能为空')
  }
  return result
})

/** 构造表单，补齐从未配置过的列表 */
function buildForm({ evaluation }: SurveySettingRespVO): SurveyEvaluationConfig {
  return {
    enabled: !!evaluation?.enabled,
    showQuestionDetail: !!evaluation?.showQuestionDetail,
    items: evaluation?.items ?? [],
    dimensions: (evaluation?.dimensions ?? []).map((item) => ({
      ...item,
      levels: item.levels ?? []
    })),
    levels: evaluation?.levels ?? []
  }
}

/** 添加维度 */
function handleAddDimension() {
  formData.value.dimensions.push({ key: createSurveyKey('d_'), name: '', levels: [] })
}

/** 删除维度，归属该维度的计分题只计入总分 */
async function handleDeleteDimension(index: number) {
  const { key, name } = formData.value.dimensions[index]
  const count = formData.value.items.filter((item) => item.dimensionKey === key).length
  if (count > 0) {
    try {
      await message.confirm(`维度「${name}」下有 ${count} 道计分题，删除后只计入总分，确定删除吗？`)
    } catch {
      return
    }
  }
  formData.value.dimensions.splice(index, 1)
  for (const item of formData.value.items) {
    if (item.dimensionKey === key) {
      delete item.dimensionKey
    }
  }
}

/** 保存 */
async function handleSave() {
  if (errors.value.length > 0) {
    message.warning('测评设置有误，请按提示修改后再保存')
    return
  }
  // 提交请求
  await save(
    () =>
      updateSurveyEvaluationSetting({
        surveyId: setting.value.surveyId,
        evaluation: formData.value
      }),
    true
  )
}
</script>

<template>
  <SurveySettingPanel
    title="测评计分"
    description="按题目计分并给出等级评语。修改后需要重新发布才生效，已提交的答卷仍按当时的版本计分"
    savable
    @save="handleSave"
    @reset="resetForm"
  >
    <div class="mb-16px flex items-center gap-10px text-14px">
      启用测评
      <ElSwitch v-model="formData.enabled" :disabled="readonly" />
      <span class="text-12px text-[var(--el-text-color-secondary)]">关闭后保留已有的计分设置</span>
    </div>
    <div v-if="formData.enabled" class="mb-16px flex items-center gap-10px text-14px">
      <span class="flex-none">交卷展示逐题得分</span>
      <ElSwitch v-model="formData.showQuestionDetail" :disabled="readonly" />
      <span class="text-12px text-[var(--el-text-color-secondary)]">
        开启后，提交答卷时向填写者展示每道计分题的作答与得分明细
      </span>
    </div>
    <ElAlert
      v-if="errors.length > 0"
      type="error"
      show-icon
      :closable="false"
      title="以下问题需要修改"
      class="!mb-16px"
    >
      <div v-for="item in errors" :key="item">{{ item }}</div>
    </ElAlert>

    <!-- 计分题 -->
    <SurveyEvaluationItems
      v-model="formData.items"
      :dimensions="formData.dimensions"
      :question-key="props.questionKey"
    />

    <!-- 总分等级 -->
    <div class="mb-8px mt-26px flex items-center gap-12px">
      <span class="text-14px font-600">总分等级</span>
      <span v-if="range" class="text-12px text-[var(--el-text-color-secondary)]">
        理论分 {{ range.min }} 至 {{ range.max }}
      </span>
    </div>
    <SurveyEvaluationLevels v-model="formData.levels" />

    <!-- 维度 -->
    <div class="mb-8px mt-26px flex items-center gap-12px">
      <span class="text-14px font-600">维度</span>
      <span class="text-12px text-[var(--el-text-color-secondary)]">
        把计分题分到不同维度，结果页展示雷达图，最多 {{ MAX_DIMENSIONS }} 个
      </span>
    </div>
    <div
      v-for="(dimension, index) in formData.dimensions"
      :key="dimension.key"
      class="mb-16px border border-[var(--el-border-color-lighter)] rounded-4px p-12px"
    >
      <div class="mb-10px flex items-center gap-12px">
        <ElInput
          v-model="dimension.name"
          :disabled="readonly"
          maxlength="30"
          placeholder="维度名称，如「沟通力」"
          class="!w-260px"
        />
        <span
          v-if="range?.dimensions[index]"
          class="flex-1 text-12px text-[var(--el-text-color-secondary)]"
        >
          理论分 {{ range.dimensions[index].min }} 至 {{ range.dimensions[index].max }}
        </span>
        <ElButton v-if="!readonly" link type="danger" @click="handleDeleteDimension(index)">
          删除维度
        </ElButton>
      </div>
      <SurveyEvaluationLevels v-model="dimension.levels" />
    </div>
    <ElButton
      v-if="!readonly"
      :disabled="formData.dimensions.length >= MAX_DIMENSIONS"
      @click="handleAddDimension"
    >
      添加维度
    </ElButton>
  </SurveySettingPanel>
</template>
