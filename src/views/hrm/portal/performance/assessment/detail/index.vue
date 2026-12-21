<!-- 我的绩效考核详情页 -->
<script lang="ts" setup>
import type {
  HrmPortalPerformanceAssessmentRespVO,
  HrmPerformanceProcessRecordRespVO,
  HrmPerformanceAssessmentRespVO
} from '@/api/hrm/portal/performance/assessment'
import { DICT_TYPE, HrmPerformanceStageType } from '@/utils/constants'
import { getFileNameFromUrl } from '@/utils/file'
import { openSafeUrl } from '@/utils/url'
import {
  getPerformanceAssessment,
  getPerformanceAssessmentProcessRecordList
} from '@/api/hrm/portal/performance/assessment'
import { PerformanceProcessRecordTimeline } from '@/views/hrm/performance/assessment/components'
import {
  formatHrmDate,
  formatHrmDateTime,
  formatHrmScore,
  isCompletionRateQuota
} from '@/views/hrm/utils'

defineOptions({ name: 'HrmPortalPerformanceAssessmentDetail' })

const message = useMessage()
const drawerVisible = ref(false)
const loading = ref(false)
const activeTab = ref('detail')
const assessment = ref<HrmPerformanceAssessmentRespVO>()
const recordList = ref<HrmPerformanceProcessRecordRespVO[]>([])

/** 打开绩效考核详情 */
async function open(
  row: HrmPortalPerformanceAssessmentRespVO | HrmPerformanceAssessmentRespVO,
  taskType?: number
) {
  if (!row.id) {
    return
  }
  let stageId: number | undefined
  if (taskType !== undefined) {
    const task = row as HrmPerformanceAssessmentRespVO
    stageId =
      taskType === HrmPerformanceStageType.OTHER_SCORE
        ? task.currentReviewStage?.id
        : task.currentStage?.id
    if (!stageId) {
      message.error('绩效任务阶段不存在')
      return
    }
  }
  drawerVisible.value = true
  activeTab.value = 'detail'
  loading.value = true
  try {
    const [assessmentData, records] = await Promise.all([
      getPerformanceAssessment(row.id, stageId),
      getPerformanceAssessmentProcessRecordList(row.id, stageId)
    ])
    assessment.value = assessmentData
    recordList.value = records
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" title="绩效详情" size="760px">
    <div v-loading="loading">
      <ElTabs v-model="activeTab">
        <ElTabPane label="绩效详情" name="detail">
          <ElDescriptions v-if="assessment" :column="2" border>
            <ElDescriptionsItem label="考核名称" :span="2">
              {{ assessment.name }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="开始日期">
              {{ formatHrmDate(assessment.startTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="结束日期">
              {{ formatHrmDate(assessment.endTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="当前阶段">
              <dict-tag
                :type="DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS"
                :value="assessment.stageType ?? 0"
              />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="绩效得分">
              {{ formatHrmScore(assessment.score) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="绩效等级">
              {{ assessment.resultLevel }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="绩效系数">
              {{ assessment.coefficient }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="归档时间" :span="2">
              {{ formatHrmDateTime(assessment.archiveTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="指标确认人">
              {{ assessment.targetConfirmationEmployeeName }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="指标确认结果">
              <ElTag v-if="assessment.targetConfirmationResult === 1" type="success" effect="plain">
                已通过
              </ElTag>
              <ElTag
                v-else-if="assessment.targetConfirmationResult === 0"
                type="danger"
                effect="plain"
              >
                已退回
              </ElTag>
            </ElDescriptionsItem>
            <ElDescriptionsItem label="自评说明" :span="2">
              {{ assessment.selfComment }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="评分说明" :span="2">
              {{ assessment.reviewerComment }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="结果说明" :span="2">
              {{ assessment.resultComment }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="结果确认时间" :span="2">
              {{ formatHrmDateTime(assessment.resultConfirmationTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="指标确认意见" :span="2">
              {{ assessment.targetConfirmationComment }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="申诉状态">
              <dict-tag
                :type="DICT_TYPE.HRM_PERFORMANCE_APPEAL_STATUS"
                :value="assessment.appealStatus ?? 0"
              />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="申诉提交时间">
              {{ formatHrmDateTime(assessment.appealSubmitTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="申诉完成时间">
              {{ formatHrmDateTime(assessment.appealTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="申诉原因" :span="2">
              {{ assessment.appealReason }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="申诉附件" :span="2">
              <div v-if="assessment.appealFileUrls?.length" class="flex flex-col items-start">
                <ElLink
                  v-for="url in assessment.appealFileUrls"
                  :key="url"
                  type="primary"
                  underline="never"
                  @click="openSafeUrl(url)"
                >
                  {{ getFileNameFromUrl(url) }}
                </ElLink>
              </div>
            </ElDescriptionsItem>
            <ElDescriptionsItem label="申诉审批意见" :span="2">
              {{ assessment.appealComment }}
            </ElDescriptionsItem>
          </ElDescriptions>

          <div
            v-if="assessment?.quotas?.length"
            class="mb-12px mt-20px text-16px text-[var(--el-text-color-primary)] font-600"
          >
            绩效指标
          </div>
          <ElTable v-if="assessment?.quotas?.length" :data="assessment.quotas" border>
            <ElTableColumn label="维度" prop="dimensionName" min-width="120" />
            <ElTableColumn label="指标" prop="name" min-width="160" />
            <ElTableColumn label="考核标准" prop="standard" min-width="200" />
            <ElTableColumn label="权重" width="80" align="center">
              <template #default="scope">{{ scope.row.weight || 0 }}%</template>
            </ElTableColumn>
            <ElTableColumn label="评分方式" width="100" align="center">
              <template #default="scope">
                {{ isCompletionRateQuota(scope.row.scoreType) ? '完成率' : '直接输入' }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="目标值" min-width="110">
              <template #default="scope">{{ scope.row.targetValue }}</template>
            </ElTableColumn>
            <ElTableColumn label="实际值" min-width="110">
              <template #default="scope">{{ scope.row.actualValue }}</template>
            </ElTableColumn>
            <ElTableColumn label="最终得分" width="90" align="center">
              <template #default="scope">{{ formatHrmScore(scope.row.finalScore) }}</template>
            </ElTableColumn>
          </ElTable>

          <div
            v-if="assessment?.reviewStages?.length"
            class="mb-12px mt-20px text-16px text-[var(--el-text-color-primary)] font-600"
          >
            评分流程
          </div>
          <ElTable v-if="assessment?.reviewStages?.length" :data="assessment.reviewStages" border>
            <ElTableColumn label="评分阶段" prop="name" min-width="130" />
            <ElTableColumn label="评分人" prop="handlerName" min-width="120" />
            <ElTableColumn label="权重" width="80" align="center">
              <template #default="scope">{{ scope.row.weight || 0 }}%</template>
            </ElTableColumn>
            <ElTableColumn label="阶段得分" width="90" align="center">
              <template #default="scope">{{ formatHrmScore(scope.row.score) }}</template>
            </ElTableColumn>
            <ElTableColumn label="评语" prop="comment" min-width="160" />
          </ElTable>
        </ElTabPane>
        <ElTabPane label="流程记录" name="record">
          <PerformanceProcessRecordTimeline :records="recordList" :loading="loading" />
        </ElTabPane>
      </ElTabs>
    </div>
  </ElDrawer>
</template>
