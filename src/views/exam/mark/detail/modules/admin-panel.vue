<!-- 管理员查看答卷与改分 -->
<script lang="ts" setup>
import type {
  ExamAnswerDetailQuestionRespVO,
  ExamAnswerDetailRespVO,
  ExamMarkRecordRespVO
} from '@/api/exam/mark'

import { getAnswerDetail, getMarkRecordList } from '@/api/exam/mark'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel } from '@/utils/dict'
import { ExamEventTimeline } from '@/views/exam/examination/components'
import { ExamQuestionView } from '@/views/exam/question/components'

import AdjustForm from './adjust-form.vue'
import RecordTimeline from './record-timeline.vue'

defineOptions({ name: 'ExamAnswerAdminPanel' })

const props = defineProps<{
  answerId: number // 答卷编号
}>()

const loading = ref(true)
const detail = ref<ExamAnswerDetailRespVO>()
const records = ref<ExamMarkRecordRespVO[]>([])
const adjustFormRef = ref<InstanceType<typeof AdjustForm>>()
const recordTimelineRef = ref<InstanceType<typeof RecordTimeline>>()
const eventTimelineRef = ref<InstanceType<typeof ExamEventTimeline>>()

/** 加载答卷与改分记录 */
async function loadDetail() {
  loading.value = true
  try {
    const [detailData, recordList] = await Promise.all([
      getAnswerDetail(props.answerId),
      getMarkRecordList(props.answerId)
    ])
    detail.value = detailData
    records.value = recordList
  } finally {
    loading.value = false
  }
}

/** 大题下的试题 */
function getSectionQuestions(key: string) {
  return (detail.value?.questions ?? []).filter((item) => item.sectionKey === key)
}

/** 试题的改分记录数 */
function getRecordCount(question: ExamAnswerDetailQuestionRespVO) {
  return records.value.filter((item) => item.answerQuestionId === question.id).length
}

/** 初始化 */
onMounted(loadDetail)
</script>

<template>
  <div v-loading="loading">
    <ContentWrap v-if="detail">
      <div class="mb-10px flex flex-wrap items-center gap-12px">
        <span class="text-18px font-bold">{{ detail.examName }}</span>
        <DictTag :type="DICT_TYPE.EXAM_ANSWER_STATUS" :value="detail.status" />
        <div class="ml-auto">
          <ElButton @click="eventTimelineRef?.open(detail)">考场记录</ElButton>
          <ElButton @click="recordTimelineRef?.open(detail.questions, records)">
            改分记录（{{ records.length }}）
          </ElButton>
        </div>
      </div>
      <ElDescriptions :column="4">
        <ElDescriptionsItem label="考生">
          {{ detail.nickname }} {{ detail.deptName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="第几次">第 {{ detail.attemptIndex }} 次</ElDescriptionsItem>
        <ElDescriptionsItem label="开考时间">
          {{ formatDateTime(detail.startTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="交卷时间">
          {{ formatDateTime(detail.submitTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="交卷方式">
          {{ getDictLabel(DICT_TYPE.EXAM_SUBMIT_TYPE, detail.submitType) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="切屏">{{ detail.switchCount }} 次</ElDescriptionsItem>
        <ElDescriptionsItem label="客观 / 主观分">
          {{ detail.objectiveScore }} / {{ detail.subjectiveScore }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="总分">
          <b class="text-18px">{{ detail.totalScore }}</b> / {{ detail.fullScore }}
          <ElTag
            v-if="detail.passed !== undefined && detail.passed !== null"
            :type="detail.passed ? 'success' : 'danger'"
            class="ml-8px"
          >
            {{ detail.passed ? '及格' : '不及格' }}
          </ElTag>
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <ContentWrap
      v-for="section in detail?.sections ?? []"
      :key="section.key"
      :title="section.title"
    >
      <div
        v-for="question in getSectionQuestions(section.key)"
        :key="question.id"
        class="border-b border-b-[var(--el-border-color-lighter)] border-b-solid py-16px"
      >
        <ExamQuestionView
          :analysis="question.analysis"
          :standard-answer="question.standardAnswer"
          :score-rule="question.scoreRule"
          :index="question.sort"
          :options="question.options"
          :score="question.fullScore"
          :stem="question.stem"
          :media-config="question.mediaConfig"
          :type="question.type"
          :user-answer="question.userAnswer ?? []"
        />
        <div class="mt-10px flex flex-wrap items-center gap-12px">
          <DictTag :type="DICT_TYPE.EXAM_ANSWER_RESULT" :value="question.result" />
          <span>
            得分 <b>{{ question.finalScore }}</b> / {{ question.fullScore }}
          </span>
          <span v-if="question.scoreRemark" class="text-[var(--el-text-color-secondary)]">
            {{ question.scoreRemark }}
          </span>
          <span v-if="question.markRemark">评语：{{ question.markRemark }}</span>
          <ElButton
            v-if="getRecordCount(question) > 0"
            link
            type="primary"
            @click="
              recordTimelineRef?.open(
                [question],
                records.filter((item) => item.answerQuestionId === question.id)
              )
            "
          >
            {{ getRecordCount(question) }} 条改分记录
          </ElButton>
          <ElButton
            v-if="detail?.editable"
            v-hasPermi="['exam:mark:adjust']"
            link
            type="danger"
            @click="adjustFormRef?.open(answerId, question)"
          >
            改分
          </ElButton>
        </div>
      </div>
    </ContentWrap>
  </div>

  <!-- 改分弹窗 -->
  <AdjustForm ref="adjustFormRef" @success="loadDetail" />
  <!-- 改分记录弹窗 -->
  <RecordTimeline ref="recordTimelineRef" />
  <!-- 考场记录弹窗 -->
  <ExamEventTimeline ref="eventTimelineRef" />
</template>
