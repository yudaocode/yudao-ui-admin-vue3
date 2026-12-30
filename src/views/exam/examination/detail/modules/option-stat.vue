<!-- 单题的作答分布 -->
<script lang="ts" setup>
import type { ExamQuestionOptionStatRespVO } from '@/api/exam/examination/statistics'

import { getQuestionOptionStat } from '@/api/exam/examination/statistics'
import { ExamJudgeAnswerOptions, ExamQuestionTypeEnum } from '@/utils/constants'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamQuestionOptionStat' })

const dialogVisible = ref(false)
const loading = ref(false)
const data = ref<ExamQuestionOptionStatRespVO>()

const items = computed(() => {
  if (!data.value) {
    return []
  }
  const { questionType, options, standardAnswer, optionCounts, answerCount } = data.value
  const choices =
    questionType === ExamQuestionTypeEnum.JUDGE
      ? ExamJudgeAnswerOptions.map((item) => ({ key: item.value as string, label: item.label }))
      : (options ?? []).map((item) => ({ key: item.key!, label: item.key! }))
  return choices.map((item) => {
    const count = optionCounts[item.key] ?? 0
    return {
      ...item,
      count,
      right: !!standardAnswer?.values?.includes(item.key),
      percentage: answerCount ? Math.round((count * 1000) / answerCount) / 10 : 0
    }
  })
})

/** 打开弹窗 */
async function open(examinationId: number, questionId: number) {
  data.value = undefined
  dialogVisible.value = true
  loading.value = true
  try {
    data.value = await getQuestionOptionStat(examinationId, questionId)
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="作答分布" width="640">
    <div v-loading="loading" class="min-h-120px">
      <template v-if="data">
        <ExamQuestionView
          :standard-answer="data.standardAnswer"
          :options="data.options"
          :stem="data.stem"
          :media-config="data.mediaConfig"
          :type="data.questionType"
        />
        <ElDivider />
        <div v-for="item in items" :key="item.key" class="mb-10px flex items-center gap-10px">
          <span class="w-40px flex-none">{{ item.label }}</span>
          <ElProgress
            :percentage="item.percentage"
            :status="item.right ? 'success' : 'exception'"
            class="flex-1"
          />
          <span class="w-60px flex-none text-right">{{ item.count }} 人</span>
        </div>
        <div class="text-[var(--el-text-color-secondary)]">
          已出分 {{ data.answerCount }} 份，未作答 {{ data.emptyCount }} 份
        </div>
      </template>
    </div>
  </Dialog>
</template>
