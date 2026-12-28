<script lang="ts" setup>
import type {
  AssessmentConfigVO,
  HrmPerformanceAssessmentTemplateDimension
} from '@/api/hrm/performance/config/assessment-template'
import {
  DICT_TYPE,
  HrmPerformanceQuotaScoreType,
  HrmPerformanceQuotaType,
  HrmPerformanceUpperLimitType
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import {
  averageWeights,
  getQuotaWeightTotal,
  isCompletionRateQuota,
  isHundred,
  validateAssessmentConfig
} from '@/views/hrm/utils'

import PerformanceAssessmentDimensionForm from '../performance-assessment-dimension-form.vue'

defineOptions({ name: 'HrmPerformanceAssessmentConfigEditor' })

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    propPrefix?: string
    showDimensions?: boolean
    targetValueReadonly?: boolean // 默认目标值是否只读：计划中以考核模板为准
  }>(),
  {
    disabled: false,
    propPrefix: '',
    showDimensions: true,
    targetValueReadonly: false
  }
)

const message = useMessage() // 消息弹窗
const model = defineModel<AssessmentConfigVO>({ required: true }) // 考核配置
const disabled = computed(() => props.disabled) // 是否禁用
const propPrefix = computed(() => props.propPrefix) // 校验字段前缀
const showDimensions = computed(() => props.showDimensions) // 是否展示维度
const dimensionFormRef = ref<InstanceType<typeof PerformanceAssessmentDimensionForm>>() // 维度表单 Ref
const currentDimensionIndex = ref<number>() // 当前维度下标
const dimensionWeightTotal = computed(() =>
  Number(
    (model.value.dimensions || [])
      .reduce((total, dimension) => total + Number(dimension.weight || 0), 0)
      .toFixed(2)
  )
)

/** 校验考核配置 */
function validate() {
  const errorMessage = validateAssessmentConfig(model.value)
  if (errorMessage) {
    message.warning(errorMessage)
    return false
  }
  return true
}

/** 格式化指标类型 */
function formatQuotaType(quotaType?: number) {
  return quotaType === HrmPerformanceQuotaType.BEHAVIOR ? '行为态度指标' : '业绩指标'
}

/** 打开考核维度表单 */
function openDimensionForm(index?: number) {
  currentDimensionIndex.value = index
  dimensionFormRef.value?.open(index === undefined ? undefined : model.value.dimensions?.[index])
}

/** 保存考核维度 */
function handleDimensionConfirm(dimension: HrmPerformanceAssessmentTemplateDimension) {
  model.value.dimensions ||= []
  if (currentDimensionIndex.value === undefined) {
    model.value.dimensions.push(dimension)
    return
  }
  model.value.dimensions.splice(currentDimensionIndex.value, 1, dimension)
}

/** 删除考核维度 */
function removeDimension(index: number) {
  model.value.dimensions?.splice(index, 1)
}

/** 平均分配维度权重 */
function averageDimensionWeight() {
  const dimensions = model.value.dimensions || []
  const weights = averageWeights(dimensions.length)
  dimensions.forEach((dimension, index) => {
    dimension.weight = weights[index]
  })
}

/** 平均分配指标权重 */
function averageQuotaWeight(dimension: HrmPerformanceAssessmentTemplateDimension) {
  const quotas = dimension.quotas || []
  const weights = averageWeights(quotas.length)
  quotas.forEach((quota, index) => {
    quota.weight = weights[index]
  })
}

/** 添加考核指标 */
function addQuota(dimensionIndex: number) {
  const dimension = model.value.dimensions?.[dimensionIndex]
  if (!dimension) {
    return
  }
  dimension.quotas ||= []
  dimension.quotas.push({
    name: '',
    illustrate: '',
    standard: '',
    weight: undefined,
    scoreType: HrmPerformanceQuotaScoreType.DIRECT_INPUT,
    targetValue: ''
  })
}

/** 删除考核指标 */
function removeQuota(dimensionIndex: number, quotaIndex: number) {
  model.value.dimensions?.[dimensionIndex]?.quotas?.splice(quotaIndex, 1)
}

defineExpose({ validate })
</script>

<template>
  <ElRow :gutter="20">
    <ElCol :span="8">
      <ElFormItem label="总分计算" :prop="`${propPrefix}scoreCalculation`">
        <ElSelect
          v-model="model.scoreCalculation"
          :disabled="disabled"
          class="!w-1/1"
          placeholder="请选择"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_PERFORMANCE_SCORE_CALCULATION)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
    </ElCol>
    <ElCol :span="8">
      <ElFormItem label="评分上限类型" :prop="`${propPrefix}upperLimitType`">
        <ElSelect
          v-model="model.upperLimitType"
          :disabled="disabled"
          class="!w-1/1"
          placeholder="请选择"
        >
          <ElOption label="统一上限" :value="HrmPerformanceUpperLimitType.UNIFIED" />
        </ElSelect>
      </ElFormItem>
    </ElCol>
    <ElCol :span="8">
      <ElFormItem label="评分上限" :prop="`${propPrefix}upperLimitScore`">
        <ElInputNumber
          v-model="model.upperLimitScore"
          :disabled="disabled"
          :min="0"
          :precision="2"
          class="!w-1/1"
          placeholder="请输入评分上限"
        />
      </ElFormItem>
    </ElCol>
  </ElRow>
  <ElAlert
    class="mb-16px"
    :closable="false"
    type="info"
    show-icon
    title="总分 = 评分 × 维度权重 × 指标权重，再累加；维度权重合计须为 100%，不可编辑维度的指标权重合计须为 100%，可编辑维度不可超过 100%。"
  />
  <ElAlert
    class="mb-16px"
    :closable="false"
    type="info"
    show-icon
    :title="`完成率指标得分 = min(实际值 ÷ 目标值, 1) × 评分上限，由系统计算；目标值、实际值须为纯数字。系统制定指标或不可编辑维度的完成率指标必须配置默认目标值。${props.targetValueReadonly ? '计划中的默认目标值仅供查看，如需修改请调整考核模板。' : ''}`"
  />
  <slot name="after-score-config"></slot>

  <template v-if="showDimensions">
    <div class="mb-12px flex items-center justify-between">
      <div>
        <span class="font-600">考核维度</span>
        <span class="ml-16px text-13px text-gray-500">
          当前维度权重合计：
          <span
            :class="
              !model.dimensions?.length
                ? 'text-gray-500'
                : isHundred(dimensionWeightTotal)
                  ? 'text-[var(--el-color-success)]'
                  : 'text-[var(--el-color-danger)]'
            "
          >
            {{ model.dimensions?.length ? `${dimensionWeightTotal}%` : '' }}
          </span>
        </span>
      </div>
      <div>
        <ElButton
          :disabled="disabled || !model.dimensions?.length"
          @click="averageDimensionWeight"
        >
          平均分配
        </ElButton>
        <ElButton :disabled="disabled" type="primary" @click="openDimensionForm()">
          <Icon icon="ep:plus" class="mr-5px" /> 新增考核维度
        </ElButton>
      </div>
    </div>

    <ElEmpty v-if="!model.dimensions?.length" :image-size="80" description="暂无考核维度" />
    <div
      v-for="(dimension, dimensionIndex) in model.dimensions"
      :key="dimensionIndex"
      class="mb-16px overflow-hidden border border-solid border-[var(--el-border-color)] rounded-4px"
    >
      <div
        class="flex items-center justify-between border-b border-b-solid border-b-[var(--el-border-color)] bg-[var(--el-fill-color-light)] px-16px py-12px"
      >
        <div>
          <div class="flex items-center gap-12px">
            <span class="font-600">{{ dimension.name }}</span>
            <ElTag effect="plain">{{ formatQuotaType(dimension.quotaType) }}</ElTag>
            <span class="text-13px">
              维度权重
              <span class="text-[var(--el-color-warning)]"> {{ dimension.weight || 0 }}% </span>
            </span>
            <ElTag v-if="dimension.allowEdit" effect="plain" type="success">允许员工填写</ElTag>
          </div>
          <div v-if="dimension.remark" class="mt-6px text-12px text-gray-500">
            {{ dimension.remark }}
          </div>
        </div>
        <div class="shrink-0">
          <ElButton
            :disabled="disabled"
            link
            type="primary"
            @click="openDimensionForm(dimensionIndex)"
          >
            编辑
          </ElButton>
          <ElButton
            :disabled="disabled"
            link
            type="danger"
            @click="removeDimension(dimensionIndex)"
          >
            删除
          </ElButton>
        </div>
      </div>
      <div class="p-16px">
        <div class="mb-12px flex items-center justify-between">
          <span class="text-13px text-gray-500">
            指标权重合计：
            <span
              :class="
                isHundred(getQuotaWeightTotal(dimension))
                  ? 'text-[var(--el-color-success)]'
                  : 'text-[var(--el-color-danger)]'
              "
            >
              {{ getQuotaWeightTotal(dimension) }}%
            </span>
          </span>
          <div>
            <ElButton
              :disabled="disabled || !dimension.quotas?.length"
              @click="averageQuotaWeight(dimension)"
            >
              平均分配
            </ElButton>
            <ElButton :disabled="disabled" @click="addQuota(dimensionIndex)">
              <Icon icon="ep:plus" class="mr-5px" /> 新增指标项
            </ElButton>
          </div>
        </div>
        <ElTable :data="dimension.quotas" border empty-text="暂无考核指标">
          <ElTableColumn label="指标名称" min-width="150">
            <template #default="scope">
              <ElInput
                v-model="scope.row.name"
                :disabled="disabled"
                maxlength="50"
                placeholder="请输入指标名称"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="指标说明" min-width="190">
            <template #default="scope">
              <ElInput
                v-model="scope.row.illustrate"
                :autosize="{ minRows: 1, maxRows: 3 }"
                :disabled="disabled"
                maxlength="200"
                placeholder="请输入指标说明"
                resize="none"
                type="textarea"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="考核标准" min-width="190">
            <template #default="scope">
              <ElInput
                v-model="scope.row.standard"
                :autosize="{ minRows: 1, maxRows: 3 }"
                :disabled="disabled"
                maxlength="200"
                placeholder="请输入考核标准"
                resize="none"
                type="textarea"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="指标权重" width="130">
            <template #default="scope">
              <div class="flex items-center gap-6px">
                <ElInputNumber
                  v-model="scope.row.weight"
                  :controls="false"
                  :disabled="disabled"
                  :max="100"
                  :min="0"
                  :precision="2"
                  class="!w-1/1"
                />
                <span class="text-gray-500">%</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="评分方式" width="130">
            <template #default="scope">
              <ElSelect v-model="scope.row.scoreType" :disabled="disabled" class="!w-1/1">
                <ElOption label="直接输入" :value="HrmPerformanceQuotaScoreType.DIRECT_INPUT" />
                <ElOption label="完成率" :value="HrmPerformanceQuotaScoreType.COMPLETION_RATE" />
              </ElSelect>
            </template>
          </ElTableColumn>
          <ElTableColumn label="默认目标值" width="140">
            <template #default="scope">
              <span v-if="props.targetValueReadonly">{{ scope.row.targetValue }}</span>
              <ElInput
                v-else
                v-model="scope.row.targetValue"
                :disabled="disabled"
                maxlength="200"
                :placeholder="isCompletionRateQuota(scope.row.scoreType) ? '大于 0 的数字' : '选填'"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="操作" align="center" width="80">
            <template #default="scope">
              <ElButton
                :disabled="disabled"
                link
                type="danger"
                @click="removeQuota(dimensionIndex, scope.$index)"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </div>
    </div>
    <PerformanceAssessmentDimensionForm ref="dimensionFormRef" @confirm="handleDimensionConfirm" />
  </template>
</template>
