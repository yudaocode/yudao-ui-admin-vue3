<script lang="ts" setup>
import type {
  HrmPerformanceAssessmentQuotaRespVO,
  HrmPortalPerformanceScorePreviewRespVO
} from '@/api/hrm/performance/assessment'
import type { HrmPerformanceAssessmentRespVO } from '@/api/hrm/portal/performance/assessment'

import { useDebounceFn } from '@vueuse/core'

import {
  getPerformanceAssessment,
  previewPerformanceAssessmentScore,
  rejectPerformanceAssessmentReviewStage,
  scorePerformanceAssessment
} from '@/api/hrm/portal/performance/assessment'
import { HrmPerformanceAssessmentStageStatus, HrmPerformanceRaterType } from '@/utils/constants'
import { isCompletionRateQuota, isValidActualValue } from '@/views/hrm/utils'

defineOptions({ name: 'HrmPortalPerformanceReviewForm' })

const emit = defineEmits<{
  success: []
}>() // 定义组件事件

const message = useMessage() // 消息弹窗
const drawerVisible = ref(false) // 抽屉是否展示
const loading = ref(false) // 加载中
const submitting = ref(false) // 提交中
const detail = ref<Partial<HrmPerformanceAssessmentRespVO>>({}) // 详情数据
const stageComment = ref('') // 阶段评语
const scorePreview = ref<HrmPortalPerformanceScorePreviewRespVO>() // 分数预览
let cancelPreview: (() => void) | undefined // 取消进行中的试算回调
const currentStage = computed(() => detail.value.currentReviewStage) // 当前评分阶段
const actualValueEditable = computed(() => currentStage.value?.actualValueEditable === true) // 当前阶段是否录入完成率实际值
const hasCompletionRateQuota = computed(() =>
  (detail.value.quotas || []).some((quota) => isCompletionRateQuota(quota.scoreType))
) // 是否包含完成率指标
const quotaPreviewScoreMap = computed(
  () =>
    new Map(
      (scorePreview.value?.quotaScores || []).map((score) => [score.assessmentQuotaId, score.score])
    )
) // 后端试算的指标得分
const canReject = computed(
  () =>
    currentStage.value?.rejectAuthority === true &&
    !!detail.value.reviewStages?.some(
      (stage) =>
        stage.status === HrmPerformanceAssessmentStageStatus.PROCESSED &&
        // 按 sort、编号排序：sort 相同时编号更小的阶段在前
        ((stage.sort || 0) < (currentStage.value?.sort || 0) ||
          ((stage.sort || 0) === (currentStage.value?.sort || 0) &&
            (stage.id || 0) < (currentStage.value?.id || 0)))
    )
)

watch(drawerVisible, (visible) => {
  document.body.classList.toggle('hrm-performance-review-open', visible)
  if (!visible) {
    invalidatePreview()
  }
})

/** 打开弹窗 */
async function open(assessmentId?: number, stageId?: number) {
  if (!assessmentId || !stageId) {
    return
  }
  drawerVisible.value = true
  loading.value = true
  stageComment.value = ''
  invalidatePreview()
  detail.value = {} // 清空上次打开的数据，使其未返回的试算结果失效
  try {
    // 获取表单数据
    detail.value = await getPerformanceAssessment(assessmentId, stageId)
    stageComment.value = detail.value.currentReviewStage?.comment || ''
    const scoreMap = new Map(
      (detail.value.currentReviewStage?.quotaScoreList || []).map((score) => [
        score.assessmentQuotaId,
        score.score
      ])
    )
    detail.value.quotas?.forEach((quota) => {
      quota.finalScore = scoreMap.get(quota.id)
    })
    schedulePreview()
  } finally {
    loading.value = false
  }
}

/** 判断指标是否已填写完整：手工指标需评分，录入阶段的完成率指标需合法实际值 */
function isQuotaFilled(quota: HrmPerformanceAssessmentQuotaRespVO) {
  if (isCompletionRateQuota(quota.scoreType)) {
    return !actualValueEditable.value || isValidActualValue(quota.actualValue)
  }
  return quota.finalScore !== undefined && quota.finalScore !== null
}

/** 构建试算输入快照：手工指标取评分，完成率指标取实际值 */
function buildPreviewKey() {
  return JSON.stringify([
    detail.value.id,
    currentStage.value?.id,
    (detail.value.quotas || []).map((quota) => [
      quota.id,
      isCompletionRateQuota(quota.scoreType) ? quota.actualValue : quota.finalScore
    ])
  ])
}

/** 作废当前试算：取消进行中的试算回调，并清空已展示的结果 */
function invalidatePreview() {
  cancelPreview?.()
  cancelPreview = undefined
  scorePreview.value = undefined
}

/** 预览绩效分数 */
async function previewScore() {
  invalidatePreview()
  // 抽屉已关闭、仍在加载或正在提交时，不再发起排队中的试算
  if (!drawerVisible.value || loading.value || submitting.value) {
    return
  }
  const stage = currentStage.value
  const quotaList = detail.value.quotas || []
  if (!detail.value.id || !stage?.id || !quotaList.length || !quotaList.every(isQuotaFilled)) {
    return
  }
  // 本次试算被新的输入、关闭或重新打开取代后，丢弃其结果
  let cancelled = false
  cancelPreview = () => {
    cancelled = true
  }
  const previewKey = buildPreviewKey()
  try {
    const result = await previewPerformanceAssessmentScore({
      assessmentId: detail.value.id,
      reviewStageId: stage.id,
      quotas: quotaList
    })
    if (!cancelled && previewKey === buildPreviewKey()) {
      scorePreview.value = result
    }
  } catch {
    if (!cancelled && previewKey === buildPreviewKey()) {
      scorePreview.value = undefined
    }
  }
}
const debouncePreview = useDebounceFn(previewScore, 250) // 评分预览调度器

/** 评分输入变化：立即作废当前试算，再防抖重新试算 */
function schedulePreview() {
  invalidatePreview()
  debouncePreview()
}

/** 驳回至上一评分阶段 */
async function rejectPreviousStage() {
  const stage = currentStage.value
  if (!detail.value.id || !stage?.id) {
    return
  }
  let reason: string | undefined
  try {
    const { value } = await message.prompt('请输入驳回原因', '驳回上一评分阶段')
    reason = value?.trim()
  } catch {
    return
  }
  if (!reason) {
    message.warning('驳回原因不能为空')
    return
  }
  submitting.value = true
  try {
    await rejectPerformanceAssessmentReviewStage({
      assessmentId: detail.value.id,
      reviewStageId: stage.id,
      reason
    })
    message.success('上一评分阶段已驳回')
    drawerVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    submitting.value = false
  }
}

/** 提交绩效评分 */
async function submitReview() {
  const stage = currentStage.value
  if (!detail.value.id || !stage?.id) {
    return
  }
  const quotaList = detail.value.quotas || []
  if (!quotaList.length || !quotaList.every(isQuotaFilled)) {
    message.error(
      hasCompletionRateQuota.value && actualValueEditable.value
        ? '请完成全部指标评分，并填写完成率指标的实际值（不小于 0 的数字）'
        : '请完成全部指标评分'
    )
    return
  }
  if (stage.requiredSetting && !stageComment.value.trim()) {
    message.error('请填写本阶段评语')
    return
  }
  // 提交请求
  submitting.value = true
  try {
    await scorePerformanceAssessment({
      assessmentId: detail.value.id,
      reviewStageId: stage.id,
      comment: stageComment.value.trim(),
      selfComment:
        stage.raterType === HrmPerformanceRaterType.SELF ? stageComment.value.trim() : undefined,
      reviewerComment:
        stage.raterType === HrmPerformanceRaterType.SELF ? undefined : stageComment.value.trim(),
      quotas: quotaList
    })
    message.success('当前阶段评分已提交')
    drawerVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    submitting.value = false
  }
}

/** 清理页面样式和进行中的试算 */
onBeforeUnmount(() => {
  document.body.classList.remove('hrm-performance-review-open')
  invalidatePreview()
})

/** 供父组件打开表单抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" title="绩效评分" size="880px" destroy-on-close>
    <div v-loading="loading" class="min-w-0">
      <div class="mb-16px flex items-start justify-between gap-16px">
        <div>
          <div class="text-20px text-[var(--el-text-color-primary)] font-600">
            {{ detail.employeeName }}
          </div>
          <div class="mt-4px text-13px text-[var(--el-text-color-secondary)]">
            {{ detail.name }}
          </div>
        </div>
        <div class="flex items-center gap-8px whitespace-nowrap">
          <ElTag type="warning" effect="plain">{{ currentStage?.name || '待评分' }}</ElTag>
          <span>权重 {{ currentStage?.weight || 0 }}%</span>
        </div>
      </div>

      <div
        v-if="detail.reviewStages?.length"
        class="mb-16px border-t border-t-solid border-t-[var(--el-border-color-lighter)]"
      >
        <div
          v-for="stage in detail.reviewStages"
          :key="stage.id"
          class="min-h-52px grid grid-cols-[minmax(180px,1fr)_70px_80px_70px] items-center border-b border-b-solid border-b-[var(--el-border-color-lighter)]"
        >
          <div class="flex flex-col">
            <span>{{ stage.name }}</span>
            <span class="mt-4px text-13px text-[var(--el-text-color-secondary)]">
              {{ stage.handlerName }}
            </span>
          </div>
          <span>{{ stage.weight || 0 }}%</span>
          <ElTag
            v-if="stage.status === HrmPerformanceAssessmentStageStatus.PROCESSED"
            type="success"
            effect="plain"
          >
            已完成
          </ElTag>
          <ElTag
            v-else-if="stage.status === HrmPerformanceAssessmentStageStatus.PENDING"
            type="warning"
            effect="plain"
          >
            待评分
          </ElTag>
          <ElTag v-else type="info" effect="plain">未开始</ElTag>
          <span class="text-right">{{ stage.score }}</span>
        </div>
      </div>

      <ElAlert
        v-if="currentStage?.rejectReason"
        class="mb-16px"
        :closable="false"
        type="warning"
        show-icon
        :title="`评分被驳回：${currentStage.rejectReason}`"
      />

      <div
        v-if="scorePreview"
        class="mb-16px min-h-48px flex items-center justify-between gap-20px border-y border-y-solid border-y-[var(--el-border-color-lighter)] py-8px"
        aria-live="polite"
      >
        <div class="flex items-center gap-8px">
          <span class="text-13px text-[var(--el-text-color-secondary)]">本阶段试算</span>
          <strong v-if="scorePreview.stageScore != null">{{ scorePreview.stageScore }} 分</strong>
          <ElTag v-if="scorePreview.stageResultLevel" size="small" effect="plain">
            {{ scorePreview.stageResultLevel }}
          </ElTag>
        </div>
        <div class="flex items-center gap-8px">
          <span class="text-13px text-[var(--el-text-color-secondary)]">当前累计分</span>
          <strong v-if="scorePreview.cumulativeScore != null">
            {{ scorePreview.cumulativeScore }} 分
          </strong>
          <ElTag
            v-if="scorePreview.cumulativeResultLevel"
            size="small"
            type="success"
            effect="plain"
          >
            {{ scorePreview.cumulativeResultLevel }}
          </ElTag>
        </div>
      </div>

      <ElAlert
        class="mb-12px"
        :closable="false"
        type="info"
        show-icon
        :title="`${detail.upperLimitScore != null ? `单项评分范围为 0～${detail.upperLimitScore} 分，` : '单项评分'}最多保留两位小数；总分按评分、维度权重和指标权重计算。`"
      />
      <ElAlert
        v-if="hasCompletionRateQuota"
        class="mb-12px"
        :closable="false"
        :type="actualValueEditable ? 'warning' : 'info'"
        show-icon
        :title="
          actualValueEditable
            ? '完成率指标请在本阶段录入实际值（纯数字），提交后后续阶段只读；得分 = min(实际值 ÷ 目标值, 1) × 评分上限，由系统计算。'
            : '完成率指标的实际值由首个评分阶段录入，当前只读；得分由系统按目标值和实际值计算。'
        "
      />

      <ElTable :data="detail.quotas || []" border>
        <ElTableColumn label="维度" prop="dimensionName" width="110" show-overflow-tooltip />
        <ElTableColumn label="指标" prop="name" min-width="145" show-overflow-tooltip />
        <ElTableColumn label="目标值" prop="targetValue" min-width="125" show-overflow-tooltip />
        <ElTableColumn label="实际值" min-width="125">
          <template #default="scope">
            <span v-if="isCompletionRateQuota(scope.row.scoreType) && !actualValueEditable">
              {{ scope.row.actualValue }}
            </span>
            <ElInput
              v-else-if="isCompletionRateQuota(scope.row.scoreType)"
              v-model="scope.row.actualValue"
              maxlength="1000"
              placeholder="不小于 0 的数字"
              @input="schedulePreview"
            />
            <ElInput
              v-else
              v-model="scope.row.actualValue"
              maxlength="1000"
              placeholder="实际完成情况"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="评分" width="110">
          <template #default="scope">
            <div v-if="isCompletionRateQuota(scope.row.scoreType)" class="flex flex-col">
              <span>{{ quotaPreviewScoreMap.get(scope.row.id) }}</span>
              <span class="text-12px text-[var(--el-text-color-secondary)]">完成率计算</span>
            </div>
            <ElInputNumber
              v-else
              v-model="scope.row.finalScore"
              :min="0"
              :max="detail.upperLimitScore"
              :precision="2"
              :controls="false"
              aria-label="指标评分"
              class="!w-1/1"
              @change="schedulePreview"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="评语" min-width="160">
          <template #default="scope">
            <ElInput v-model="scope.row.comment" maxlength="1000" placeholder="指标评语" />
          </template>
        </ElTableColumn>
      </ElTable>

      <ElInput
        v-model="stageComment"
        class="mt-16px"
        type="textarea"
        :rows="3"
        maxlength="2000"
        :placeholder="currentStage?.raterType === 4 ? '自评说明' : '评分说明'"
        show-word-limit
      />
    </div>

    <template #footer>
      <ElButton
        v-if="canReject"
        :loading="submitting"
        plain
        type="danger"
        @click="rejectPreviousStage"
      >
        驳回上一阶段
      </ElButton>
      <ElButton @click="drawerVisible = false">取 消</ElButton>
      <ElButton :loading="submitting" type="primary" @click="submitReview">提交评分</ElButton>
    </template>
  </ElDrawer>
</template>

<style scoped>
:global(body.hrm-performance-review-open .el-backtop) {
  display: none;
}
</style>
