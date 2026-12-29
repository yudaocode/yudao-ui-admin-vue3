<!-- 文本类题目的最近作答 -->
<script lang="ts" setup>
import type { SurveyQuestionStatRespVO, SurveyStatisticsTextRespVO } from '@/api/survey/statistics'

import { getSurveyStatisticsTextList } from '@/api/survey/statistics'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

import { useDataContext } from '../use-data-context'
import { getFilterCols } from '../utils'

defineOptions({ name: 'SurveyDataStatTexts' })
const props = defineProps<{
  stat: SurveyQuestionStatRespVO
}>()

const COLLAPSED_COUNT = 5

const { navigate, questions, surveyId } = useDataContext()

const loading = ref(false)
const expanded = ref(false)
const colKey = ref('')
const texts = ref<SurveyStatisticsTextRespVO[]>(props.stat.texts ?? [])

const cols = computed(() => {
  const question = questions.value.find((item) => item.key === props.stat.questionKey)?.question
  return question && question.type !== SurveyQuestionTypeEnum.DATE_RANGE
    ? getFilterCols(question)
    : []
})
const visibleTexts = computed(() =>
  expanded.value ? texts.value : texts.value.slice(0, COLLAPSED_COUNT)
)

/** 按列、填空项或子题查看 */
async function handleColChange() {
  loading.value = true
  try {
    texts.value = await getSurveyStatisticsTextList(
      { surveyId: surveyId.value },
      props.stat.questionKey,
      colKey.value || undefined
    )
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div v-loading="loading">
    <ElSelect
      v-if="cols.length"
      v-model="colKey"
      size="small"
      aria-label="查看的列"
      :empty-values="[null, undefined]"
      class="mb-8px !w-200px"
      @change="handleColChange"
    >
      <ElOption label="全部内容" value="" />
      <ElOption v-for="col in cols" :key="col.key" :label="col.label" :value="col.key" />
    </ElSelect>
    <ul v-if="texts.length" class="m-0 list-none p-0">
      <li
        v-for="(item, index) in visibleTexts"
        :key="index"
        class="flex gap-16px border-b border-[var(--el-border-color-lighter)] py-8px text-13px"
      >
        <span class="min-w-0 flex-1 whitespace-pre-wrap break-words">{{ item.value }}</span>
        <span class="flex-none text-[var(--el-text-color-secondary)]">
          {{ item.answerId ? formatDateTime(item.endTime) : formatDate(item.endTime) }}
        </span>
      </li>
    </ul>
    <p v-else class="m-0 text-13px text-[var(--el-text-color-secondary)]">没有作答内容</p>
    <div class="mt-8px flex gap-12px">
      <ElButton
        v-if="texts.length > COLLAPSED_COUNT"
        link
        type="primary"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起' : `查看更多（最近 ${texts.length} 条）` }}
      </ElButton>
      <ElButton
        v-if="stat.answerCount > texts.length"
        link
        type="primary"
        class="!ml-0"
        @click="navigate('answer', { questionKey: stat.questionKey })"
      >
        在答卷中查看全部
      </ElButton>
    </div>
  </div>
</template>
