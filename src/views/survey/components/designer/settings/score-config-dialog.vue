<!-- 分值释义与追问设置：评分、NPS 共用，每个可选分值一行 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import type { ScoreConfigRow } from '../utils'

import { SURVEY_DEFAULT_REASON_PLACEHOLDER } from '@/views/survey/components/schema'

import { fillSatisfaction, getScoreConfigRows, patchObject, toScoreConfigs } from '../utils'

defineOptions({ name: 'SurveyDesignerScoreConfigDialog' })

const emit = defineEmits<{ change: [question: SurveyQuestion] }>()

const dialogVisible = ref(false)
const question = ref<SurveyQuestion>() // 正在设置的题目
const rows = ref<ScoreConfigRow[]>([])

/** 打开弹窗 */
function open(value: SurveyQuestion) {
  question.value = value
  rows.value = getScoreConfigRows(value)
  dialogVisible.value = true
}

/** 快捷填充满意度释义 */
function handleFill() {
  rows.value = fillSatisfaction(rows.value)
}

/** 保存设置 */
function handleSubmit() {
  const target = question.value
  if (target) {
    const scoreConfigs = toScoreConfigs(rows.value)
    emit(
      'change',
      patchObject(target, { props: patchObject(target.props ?? {}, { scoreConfigs }) })
    )
  }
  dialogVisible.value = false
}

/** 供父组件打开分值设置弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="分值释义与追问设置" width="720px">
    <div class="mb-12px flex items-center justify-between gap-16px">
      <span class="text-13px text-[var(--el-text-color-secondary)]">
        选中分值后展示释义；开启追问后，可继续填写原因
      </span>
      <ElButton @click="handleFill">快捷填充满意度释义</ElButton>
    </div>
    <ElTable :data="rows" row-key="value" max-height="460">
      <ElTableColumn label="分值" prop="value" width="70" align="center" />
      <ElTableColumn label="分值释义" min-width="180">
        <template #default="{ row }">
          <ElInput
            v-model="row.explain"
            maxlength="50"
            placeholder="例如：非常满意"
            :aria-label="`${row.value} 分的释义`"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="显示追问框" width="100" align="center">
        <template #default="{ row }">
          <ElSwitch v-model="row.showInput" :aria-label="`${row.value} 分显示追问框`" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="追问提示文案" min-width="200">
        <template #default="{ row }">
          <ElInput
            v-model="row.placeholder"
            maxlength="100"
            :disabled="!row.showInput"
            :placeholder="SURVEY_DEFAULT_REASON_PLACEHOLDER"
            :aria-label="`${row.value} 分的追问提示`"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="追问必填" width="90" align="center">
        <template #default="{ row }">
          <ElCheckbox
            v-model="row.required"
            :disabled="!row.showInput"
            :aria-label="`${row.value} 分追问必填`"
          />
        </template>
      </ElTableColumn>
    </ElTable>
    <template #footer>
      <ElButton type="primary" @click="handleSubmit">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
