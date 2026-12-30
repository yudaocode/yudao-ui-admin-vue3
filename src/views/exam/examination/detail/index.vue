<!-- 考试详情：考生与成绩、在考监控、考情统计 -->
<script lang="ts" setup>
import type { ExamExaminationRespVO } from '@/api/exam/examination'

import { getExam } from '@/api/exam/examination'
import {
  DICT_TYPE,
  ExamStandardAnswerVisibleTypeOptions,
  ExamExaminationDisplayStatusEnum,
  ExamScoreVisibleTypeOptions,
  getExamEnumLabel
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'

import CandidateList from './modules/candidate-list.vue'
import MonitorList from './modules/monitor-list.vue'
import StatisticsPanel from './modules/statistics-panel.vue'

defineOptions({ name: 'ExamExaminationDetail' })

const route = useRoute()
const router = useRouter()
const message = useMessage()

const examinationId = computed(() => parseId(route.query.id) ?? 0) // 考试编号；不合法时为 0，加载时提示并返回列表
const loading = ref(true)
const exam = ref<ExamExaminationRespVO>()
const activeTab = ref('candidate')
const readonly = computed(
  () =>
    exam.value?.displayStatus === ExamExaminationDisplayStatusEnum.DRAFT ||
    exam.value?.displayStatus === ExamExaminationDisplayStatusEnum.ARCHIVED
) // 草稿与归档只能查看

/** 加载考试 */
async function loadExam() {
  const id = examinationId.value
  if (!id) {
    message.warning('考试编号不正确')
    await router.push({ name: 'ExamExamination' })
    return
  }
  loading.value = true
  try {
    const data = await getExam(id)
    // 加载期间已离开页面或切换考试
    if (id !== examinationId.value) {
      return
    }
    if (!data) {
      message.warning('考试不存在或已删除')
      await router.push({ name: 'ExamExamination' })
      return
    }
    exam.value = data
  } finally {
    loading.value = false
  }
}

/** 地址中的考试编号变化时，重新加载；先清空原考试，使各标签页按新的考试重建 */
watch(examinationId, async () => {
  if (route.name !== 'ExamExaminationDetail') {
    return
  }
  exam.value = undefined
  await loadExam()
})

/** 初始化 */
onMounted(loadExam)
</script>

<template>
  <ContentWrap v-loading="loading">
    <template v-if="exam">
      <div class="mb-10px flex items-center gap-10px">
        <span class="text-18px font-bold">{{ exam.name }}</span>
        <DictTag :type="DICT_TYPE.EXAM_DISPLAY_STATUS" :value="exam.displayStatus" />
        <ElTag v-if="exam.paused" effect="dark" type="danger">已暂停</ElTag>
      </div>
      <ElDescriptions :column="4">
        <ElDescriptionsItem label="试卷">{{ exam.paperName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="开考时间">
          {{ formatDateTime(exam.startTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="截止时间">{{ formatDateTime(exam.endTime) }}</ElDescriptionsItem>
        <ElDescriptionsItem label="作答限时">
          {{ exam.durationMinutes ? `${exam.durationMinutes} 分钟` : '不限' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="及格 / 满分">
          {{ exam.passScore }} / {{ exam.fullScore }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="成绩公布">
          {{ getExamEnumLabel(ExamScoreVisibleTypeOptions, exam.scoreVisibleType)
          }}{{ exam.scorePublishTime ? '（已公布）' : '' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="答案公布">
          {{
            getExamEnumLabel(ExamStandardAnswerVisibleTypeOptions, exam.standardAnswerVisibleType)
          }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="证书模板">
          {{ exam.certificateTemplateName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="exam.markStartTime || exam.markEndTime" label="阅卷时间">
          {{ formatDateTime(exam.markStartTime, '不限') }} 至
          {{ formatDateTime(exam.markEndTime, '不限') }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </template>
  </ContentWrap>

  <ContentWrap v-if="exam">
    <ElTabs v-model="activeTab">
      <ElTabPane label="考生与成绩" lazy name="candidate">
        <CandidateList
          :active="activeTab === 'candidate'"
          :examination-id="examinationId"
          :readonly="readonly"
          :score-visible-type="exam.scoreVisibleType"
        />
      </ElTabPane>
      <ElTabPane
        v-if="checkPermi(['exam:examination:monitor'])"
        label="在考监控"
        lazy
        name="monitor"
      >
        <MonitorList
          :active="activeTab === 'monitor'"
          :ended="exam.displayStatus === ExamExaminationDisplayStatusEnum.ENDED"
          :examination-id="examinationId"
          :paused="exam.paused"
          :readonly="readonly"
          @change="loadExam"
        />
      </ElTabPane>
      <ElTabPane
        v-if="checkPermi(['exam:examination:query'])"
        label="统计与勘误"
        lazy
        name="statistics"
      >
        <StatisticsPanel
          :active="activeTab === 'statistics'"
          :examination-id="examinationId"
          :readonly="readonly"
        />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>
</template>
