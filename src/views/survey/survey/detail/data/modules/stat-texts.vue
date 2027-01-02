<!-- 文本类题目的最近作答与词云 -->
<script lang="ts" setup>
import type { SurveyQuestionStatRespVO, SurveyStatisticsTextRespVO } from '@/api/survey/statistics'

import { getSurveyStatisticsTextList } from '@/api/survey/statistics'
import {
  SurveyQuestionTypeEnum,
  SurveyTextStatViewEnum,
  SurveyTextStatViewOptions
} from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { SurveyColorSwatch } from '@/views/survey/components/widgets'

import { useDataContext } from '../use-data-context'
import { getFilterCols } from '../utils'
import DataStatWords from './stat-words.vue'

defineOptions({ name: 'SurveyDataStatTexts' })
const props = defineProps<{
  channelCode?: string // 统计所用的渠道码，为空时为全部渠道
  stat: SurveyQuestionStatRespVO
}>()

const COLLAPSED_COUNT = 5

const { navigate, questions, surveyId } = useDataContext()

const loading = ref(false)
const viewMode = ref<string>(SurveyTextStatViewEnum.LIST)
const expanded = ref(false)
const columnKey = ref('')
const texts = ref<SurveyStatisticsTextRespVO[]>(props.stat.texts ?? [])

const cols = computed(() => {
  // 按列查看的接口不支持按渠道筛选
  if (props.channelCode) {
    return []
  }
  const question = questions.value.find((item) => item.key === props.stat.questionKey)?.question
  return question && question.type !== SurveyQuestionTypeEnum.DATE_RANGE
    ? getFilterCols(question)
    : []
})
const visibleTexts = computed(() =>
  expanded.value ? texts.value : texts.value.slice(0, COLLAPSED_COUNT)
)

const isColor = computed(() => props.stat.type === SurveyQuestionTypeEnum.COLOR)
const words = computed(() => props.stat.words ?? [])
const isWordCloud = computed(
  () => words.value.length > 0 && viewMode.value === SurveyTextStatViewEnum.WORD_CLOUD
)

/** 按列、填空项或子题查看 */
async function handleColChange() {
  loading.value = true
  try {
    texts.value = await getSurveyStatisticsTextList(
      { surveyId: surveyId.value },
      props.stat.questionKey,
      columnKey.value || undefined
    )
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div v-loading="loading">
    <div v-if="words.length || cols.length" class="mb-8px flex flex-wrap items-center gap-8px">
      <ElRadioGroup v-if="words.length" v-model="viewMode" size="small" aria-label="统计视图">
        <ElRadioButton
          v-for="item in SurveyTextStatViewOptions"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
      <template v-if="cols.length">
        <span v-if="isWordCloud" class="text-12px text-[var(--el-text-color-secondary)]">
          词云按整题统计
        </span>
        <ElSelect
          v-else
          v-model="columnKey"
          size="small"
          aria-label="查看的列"
          :empty-values="[null, undefined]"
          class="!w-200px"
          @change="handleColChange"
        >
          <ElOption label="全部内容" value="" />
          <ElOption v-for="col in cols" :key="col.key" :label="col.label" :value="col.key" />
        </ElSelect>
      </template>
    </div>
    <template v-if="isWordCloud">
      <DataStatWords :words="words" :color="isColor" />
    </template>
    <template v-else>
      <ul v-if="texts.length" class="m-0 list-none p-0">
        <li
          v-for="(item, index) in visibleTexts"
          :key="index"
          class="flex gap-16px border-b border-[var(--el-border-color-lighter)] py-8px text-13px"
        >
          <span v-if="isColor" class="min-w-0 flex flex-1 items-center gap-6px">
            <SurveyColorSwatch :color="item.value" />{{ item.value }}
          </span>
          <span v-else class="min-w-0 flex-1 whitespace-pre-wrap break-words">
            {{ item.value }}
          </span>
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
          @click="navigate('answer', { questionKey: stat.questionKey, channelCode })"
        >
          在答卷中查看全部
        </ElButton>
      </div>
    </template>
  </div>
</template>
