<!-- 我的答卷详情：路由 /exam/portal/answer-detail?id=；答案不可见时，接口不返回逐题、大题得分与答案解析 -->
<script lang="ts" setup>
import type {
  ExamPortalAnswerDetailRespVO,
  ExamPortalAnswerDetailSectionRespVO
} from '@/api/exam/portal/answer'

import { getAnswerDetail } from '@/api/exam/portal/answer'
import { parseId } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel } from '@/utils/dict'
import RankDialog from '@/views/exam/portal/exam/modules/rank-dialog.vue'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamPortalAnswerDetail' })

const route = useRoute()

const answerId = computed(() => parseId(route.query.id)) // 答卷编号；不合法时为空
const loading = ref(true)
const detail = ref<ExamPortalAnswerDetailRespVO>()
const rankDialogRef = ref<InstanceType<typeof RankDialog>>()

/** 大题标题：答案不可见时不返回大题得分，只展示满分 */
function getSectionTitle(section: ExamPortalAnswerDetailSectionRespVO) {
  if (!detail.value?.answerVisible) {
    return `${section.title}（共 ${section.fullScore} 分）`
  }
  return `${section.title}（${section.score} / ${section.fullScore} 分）`
}

/** 查看排行榜 */
function handleOpenRank() {
  if (detail.value?.examinationId) {
    void rankDialogRef.value?.open(detail.value.examinationId, detail.value.examName)
  }
}

/** 加载答卷 */
async function loadDetail() {
  const id = answerId.value
  if (!id) {
    return
  }
  loading.value = true
  try {
    detail.value = await getAnswerDetail(id)
  } finally {
    loading.value = false
  }
}

/** 地址中的答卷编号变化时，重新加载 */
watch(answerId, async () => {
  if (route.name !== 'ExamPortalAnswerDetail') {
    return
  }
  detail.value = undefined
  await loadDetail()
})

/** 初始化 */
onMounted(loadDetail)
</script>

<template>
  <ContentWrap v-if="!answerId">
    <ElEmpty description="答卷编号不正确" />
  </ContentWrap>
  <div v-else v-loading="loading" class="min-h-200px">
    <template v-if="detail">
      <ContentWrap>
        <div class="mb-10px text-18px font-bold">{{ detail.examName }}</div>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="第几次">第 {{ detail.attemptIndex }} 次</ElDescriptionsItem>
          <ElDescriptionsItem label="交卷时间">
            {{ formatDateTime(detail.submitTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="交卷方式">
            {{ getDictLabel(DICT_TYPE.EXAM_SUBMIT_TYPE, detail.submitType) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="成绩">
            <b class="text-18px">{{ detail.totalScore }}</b> / {{ detail.fullScore }}
            <ElTag :type="detail.passed ? 'success' : 'danger'" class="ml-8px">
              {{ detail.passed ? '及格' : '不及格' }}
            </ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem v-if="detail.rankVisible && detail.rank" label="本场排名">
            第 {{ detail.rank }} / {{ detail.rankTotal }} 名
            <ElButton class="ml-8px" link type="primary" @click="handleOpenRank">
              查看排行榜
            </ElButton>
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElAlert
          v-if="detail.adjusted"
          :closable="false"
          class="!mt-10px"
          show-icon
          title="成绩经过复核调整"
          type="info"
        />
        <ElAlert
          v-if="!detail.answerVisible"
          :closable="false"
          class="!mt-10px"
          show-icon
          title="答案与解析暂未公布，只展示总成绩"
          type="info"
        />
      </ContentWrap>
      <ContentWrap
        v-for="section in detail.sections"
        :key="section.key"
        :title="getSectionTitle(section)"
      >
        <div
          v-for="question in detail.questions.filter((item) => item.sectionKey === section.key)"
          :key="question.id"
          class="border-b border-b-[var(--el-border-color-lighter)] border-b-solid py-16px"
        >
          <ExamQuestionView
            :analysis="question.analysis"
            :standard-answer="question.standardAnswer"
            :index="question.sort"
            :options="question.options"
            :score="question.fullScore"
            :stem="question.stem"
            :media-config="question.mediaConfig"
            :type="question.type"
            :user-answer="question.userAnswer ?? []"
          />
          <div v-if="detail.answerVisible" class="mt-10px flex flex-wrap items-center gap-12px">
            <DictTag
              v-if="question.result !== undefined"
              :type="DICT_TYPE.EXAM_ANSWER_RESULT"
              :value="question.result"
            />
            <span>
              得分 <b>{{ question.finalScore }}</b> / {{ question.fullScore }}
            </span>
            <span v-if="question.scoreRemark" class="text-[var(--el-text-color-secondary)]">
              {{ question.scoreRemark }}
            </span>
            <span v-if="question.markRemark">评语：{{ question.markRemark }}</span>
          </div>
        </div>
      </ContentWrap>
    </template>
  </div>

  <!-- 成绩排行榜弹窗 -->
  <RankDialog ref="rankDialogRef" />
</template>
