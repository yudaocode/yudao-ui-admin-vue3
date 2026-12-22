<script lang="ts" setup>
import type {
  PerformanceHandlerStageVO,
  HrmPerformancePlanSaveReqVO,
  PerformanceReviewStageVO
} from '@/api/hrm/performance/plan'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'
import { HrmPerformanceRaterLevelSelect } from '@/views/hrm/performance/components'
import {
  HrmPerformanceAppealTimeoutAction,
  HrmPerformanceQuotaSettingType,
  HrmPerformanceRaterType,
  HrmPerformanceRaterTypeOptions,
  HrmPerformanceReviewScoringType,
  HrmPerformanceReviewVisibleContent
} from '@/utils/constants'

import PerformancePlanHandlerStageForm from './performance-plan-handler-stage-form.vue'

defineOptions({ name: 'HrmPerformancePlanProcessForm' })

const props = defineProps<{
  disabled: boolean
}>()

const model = defineModel<HrmPerformancePlanSaveReqVO>({ required: true }) // 绩效计划表单数据
const targetConfirmationStage = computed(() => model.value.targetConfirmationStage || {})
const reviewWeightTotal = computed(() =>
  Number(
    (model.value.reviewStages || [])
      .reduce((total, stage) => total + Number(stage.weight || 0), 0)
      .toFixed(2)
  )
)
const hasSelfStage = computed(() =>
  (model.value.reviewStages || []).some(
    (stage) => stage.rater?.type === HrmPerformanceRaterType.SELF
  )
)
const resultAuditStages = computed({
  get: () => model.value.resultAuditStages || [],
  set: (value: PerformanceHandlerStageVO[]) => (model.value.resultAuditStages = value)
})
const appealStages = computed({
  get: () => model.value.appealStages || [],
  set: (value: PerformanceHandlerStageVO[]) => (model.value.appealStages = value)
})
const resultAudit = computed({
  get: () => Boolean(model.value.resultAudit),
  set: (value) => {
    model.value.resultAudit = value
    if (value && !model.value.resultAuditStages?.length) {
      model.value.resultAuditStages = [createDefaultHandlerStage()]
    }
  }
})
const resultConfirmation = computed({
  get: () => Boolean(model.value.resultConfirmation),
  set: (value) => {
    model.value.resultConfirmation = value
    if (value && !model.value.appealStages?.length) {
      model.value.appealStages = [createDefaultHandlerStage()]
    }
  }
})

/** 创建默认处理节点 */
function createDefaultHandlerStage(): PerformanceHandlerStageVO {
  return {
    type: HrmPerformanceRaterType.DEPT_LEADER,
    level: 1
  }
}

/** 切换指标制定方式 */
function handleQuotaSettingChange() {
  if (model.value.quotaSettingType === HrmPerformanceQuotaSettingType.EMPLOYEE) {
    return
  }
  clearTargetConfirmation()
}

/** 切换目标确认 */
function handleTargetConfirmationChange(value: string | number | boolean) {
  model.value.targetConfirmation = Boolean(value)
  model.value.targetConfirmationStage = value
    ? { type: HrmPerformanceRaterType.SUPERIOR, level: 1 }
    : undefined
}

/** 切换目标确认人类型 */
function handleTargetConfirmerTypeChange() {
  const stage = model.value.targetConfirmationStage
  if (!stage) {
    return
  }
  stage.level =
    stage.type === HrmPerformanceRaterType.SUPERIOR ||
    stage.type === HrmPerformanceRaterType.DEPT_LEADER
      ? 1
      : undefined
  stage.employeeId = undefined
}

/** 清空目标确认配置 */
function clearTargetConfirmation() {
  model.value.targetConfirmation = false
  model.value.targetConfirmationStage = undefined
}

/** 添加评分阶段 */
function addReviewStage(raterType: number) {
  const reviewStages = model.value.reviewStages || []
  reviewStages.push({
    rater: {
      type: raterType,
      level:
        raterType === HrmPerformanceRaterType.SUPERIOR ||
        raterType === HrmPerformanceRaterType.DEPT_LEADER
          ? 1
          : undefined
    },
    weight: 0,
    scoringType: HrmPerformanceReviewScoringType.QUOTA,
    visibleContent: HrmPerformanceReviewVisibleContent.ALL,
    requiredSetting: false,
    rejectAuthority: raterType !== HrmPerformanceRaterType.SELF
  })
  model.value.reviewStages = reviewStages
}

/** 删除评分阶段 */
function removeReviewStage(index: number) {
  model.value.reviewStages?.splice(index, 1)
}

/** 切换评分人类型 */
function handleRaterTypeChange(stage: PerformanceReviewStageVO) {
  if (!stage.rater) {
    return
  }
  stage.rater.level =
    stage.rater.type === HrmPerformanceRaterType.SUPERIOR ||
    stage.rater.type === HrmPerformanceRaterType.DEPT_LEADER
      ? 1
      : undefined
  stage.rater.employeeId = undefined
  if (stage.rater.type === HrmPerformanceRaterType.SELF) {
    stage.rejectAuthority = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-1200px">
    <div class="process-section-title">指标制定</div>
    <ElFormItem label="指标制定" prop="quotaSettingType">
      <ElRadioGroup v-model="model.quotaSettingType" @change="handleQuotaSettingChange">
        <ElRadioButton :value="HrmPerformanceQuotaSettingType.SYSTEM">系统制定</ElRadioButton>
        <ElRadioButton :value="HrmPerformanceQuotaSettingType.EMPLOYEE">员工制定</ElRadioButton>
      </ElRadioGroup>
    </ElFormItem>
    <template v-if="model.quotaSettingType === HrmPerformanceQuotaSettingType.EMPLOYEE">
      <ElFormItem label="目标确认" prop="targetConfirmation">
        <ElSwitch v-model="model.targetConfirmation" @change="handleTargetConfirmationChange" />
      </ElFormItem>
      <ElRow v-if="model.targetConfirmation" :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="确认人" prop="targetConfirmationStage">
            <ElSelect
              v-model="targetConfirmationStage.type"
              :disabled="props.disabled"
              class="!w-1/1"
              placeholder="请选择确认人"
              @change="handleTargetConfirmerTypeChange"
            >
              <ElOption
                v-for="item in HrmPerformanceRaterTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="确认范围">
            <HrmPerformanceRaterLevelSelect
              v-if="
                targetConfirmationStage.type === HrmPerformanceRaterType.SUPERIOR ||
                targetConfirmationStage.type === HrmPerformanceRaterType.DEPT_LEADER
              "
              v-model="targetConfirmationStage.level"
              :rater-type="targetConfirmationStage.type"
              :disabled="props.disabled"
              class="!w-1/1"
            />
            <HrmEmployeeSelect
              v-else-if="targetConfirmationStage.type === HrmPerformanceRaterType.SPECIFIED"
              v-model="targetConfirmationStage.employeeId"
              :disabled="props.disabled"
              placeholder="请选择员工"
            />
            <span
              v-else-if="targetConfirmationStage.type === HrmPerformanceRaterType.SELF"
              class="text-gray-500"
            >
              当前被考核员工
            </span>
          </ElFormItem>
        </ElCol>
      </ElRow>
    </template>

    <div class="process-section-title">考核评分流程</div>
    <ElFormItem label="评分流程" prop="reviewStages">
      <div class="w-1/1">
        <div class="mb-8px flex min-h-40px items-center justify-between">
          <div
            :class="
              Math.abs(reviewWeightTotal - 100) < 0.001
                ? 'text-[var(--el-color-success)]'
                : 'text-[var(--el-color-danger)]'
            "
            class="font-600"
          >
            权重合计 {{ reviewWeightTotal }}%
          </div>
          <div>
            <ElButton
              :disabled="props.disabled || hasSelfStage"
              plain
              @click="addReviewStage(HrmPerformanceRaterType.SELF)"
            >
              <Icon icon="ep:plus" class="mr-5px" />新增自评
            </ElButton>
            <ElButton
              :disabled="props.disabled"
              plain
              @click="addReviewStage(HrmPerformanceRaterType.SUPERIOR)"
            >
              <Icon icon="ep:plus" class="mr-5px" />新增他评
            </ElButton>
          </div>
        </div>
        <ElTable :data="model.reviewStages" border>
          <ElTableColumn label="评分人" min-width="145">
            <template #default="scope">
              <ElSelect
                v-model="scope.row.rater.type"
                aria-label="评分人类型"
                :disabled="props.disabled"
                class="!w-1/1"
                @change="handleRaterTypeChange(scope.row)"
              >
                <ElOption label="被考核人" :value="HrmPerformanceRaterType.SELF" />
                <ElOption label="上级" :value="HrmPerformanceRaterType.SUPERIOR" />
                <ElOption label="部门负责人" :value="HrmPerformanceRaterType.DEPT_LEADER" />
                <ElOption label="指定评分人" :value="HrmPerformanceRaterType.SPECIFIED" />
              </ElSelect>
            </template>
          </ElTableColumn>
          <ElTableColumn label="评分人范围" min-width="190">
            <template #default="scope">
              <HrmPerformanceRaterLevelSelect
                v-if="
                  scope.row.rater.type === HrmPerformanceRaterType.SUPERIOR ||
                  scope.row.rater.type === HrmPerformanceRaterType.DEPT_LEADER
                "
                v-model="scope.row.rater.level"
                :rater-type="scope.row.rater.type"
                aria-label="评分人层级"
                :disabled="props.disabled"
                class="!w-1/1"
              />
              <HrmEmployeeSelect
                v-else-if="scope.row.rater.type === HrmPerformanceRaterType.SPECIFIED"
                v-model="scope.row.rater.employeeId"
                :disabled="props.disabled"
                placeholder="请选择评分人"
              />
              <span v-else class="text-gray-500">当前被考核员工</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="评分权重" width="125">
            <template #default="scope">
              <div class="flex items-center gap-6px">
                <ElInputNumber
                  v-model="scope.row.weight"
                  :controls="false"
                  :disabled="props.disabled"
                  :max="100"
                  :min="0.01"
                  :precision="2"
                  aria-label="评分权重"
                  class="!w-1/1"
                />
                <span class="text-gray-500">%</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="评分方式" min-width="160">
            <template #default="scope">
              <ElSelect
                v-model="scope.row.scoringType"
                aria-label="评分方式"
                :disabled="props.disabled"
                class="!w-1/1"
              >
                <ElOption label="按指标评分" :value="HrmPerformanceReviewScoringType.QUOTA" />
              </ElSelect>
            </template>
          </ElTableColumn>
          <ElTableColumn label="可见内容" min-width="145">
            <template #default="scope">
              <ElSelect
                v-model="scope.row.visibleContent"
                aria-label="可见内容"
                :disabled="props.disabled"
                class="!w-1/1"
              >
                <ElOption label="全部评分" :value="HrmPerformanceReviewVisibleContent.ALL" />
                <ElOption label="仅自己" :value="HrmPerformanceReviewVisibleContent.SELF" />
              </ElSelect>
            </template>
          </ElTableColumn>
          <ElTableColumn label="评语必填" align="center" width="95">
            <template #default="scope">
              <ElSwitch
                v-model="scope.row.requiredSetting"
                aria-label="评语必填"
                :disabled="props.disabled"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="允许驳回" align="center" width="95">
            <template #default="scope">
              <ElSwitch
                v-model="scope.row.rejectAuthority"
                :disabled="props.disabled || scope.row.rater.type === HrmPerformanceRaterType.SELF"
                aria-label="允许驳回"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="操作" align="center" width="72">
            <template #default="scope">
              <ElButton
                :disabled="props.disabled"
                link
                title="删除评分阶段"
                type="danger"
                @click="removeReviewStage(scope.$index)"
              >
                <Icon icon="ep:delete" />
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>
    </ElFormItem>

    <div class="process-section-title">
      <span>结果审核</span>
      <span class="process-section-tip">
        审核驳回后，员工重新提交评分；已通过的审核层级保留，从驳回层级继续处理。
      </span>
    </div>
    <ElFormItem label="启用结果审核" prop="resultAudit">
      <ElSwitch v-model="resultAudit" :disabled="props.disabled" />
    </ElFormItem>
    <ElFormItem v-if="model.resultAudit" label="审核节点" prop="resultAuditStages">
      <PerformancePlanHandlerStageForm v-model="resultAuditStages" :disabled="props.disabled" />
    </ElFormItem>

    <div class="process-section-title">
      <span>结果确认</span>
      <span class="process-section-tip">
        员工确认考核结果；如有异议，可发起申诉，并由配置的申诉节点逐级处理。
      </span>
    </div>
    <ElFormItem label="启用结果确认" prop="resultConfirmation">
      <ElSwitch v-model="resultConfirmation" :disabled="props.disabled" />
    </ElFormItem>
    <template v-if="model.resultConfirmation">
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="超期天数" prop="appealTimeoutDays">
            <ElInputNumber
              v-model="model.appealTimeoutDays"
              :disabled="props.disabled"
              :max="100"
              :min="1"
              :precision="0"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="超期处理" prop="appealTimeoutAction">
            <ElSelect v-model="model.appealTimeoutAction" :disabled="props.disabled" class="!w-1/1">
              <ElOption label="未审批自动拒绝" :value="HrmPerformanceAppealTimeoutAction.REJECT" />
              <ElOption label="未审批自动通过" :value="HrmPerformanceAppealTimeoutAction.APPROVE" />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
    </template>
    <ElFormItem v-if="model.resultConfirmation" label="申诉节点" prop="appealStages">
      <PerformancePlanHandlerStageForm v-model="appealStages" :disabled="props.disabled" />
    </ElFormItem>
  </div>
</template>

<style scoped>
.process-section-title {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-left: 10px;
  margin: 8px 0 16px;
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  border-left: 3px solid var(--el-color-primary);
}

.process-section-title:not(:first-child) {
  margin-top: 28px;
}

.process-section-tip {
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
</style>
