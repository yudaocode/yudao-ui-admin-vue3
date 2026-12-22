<script lang="ts" setup>
import type { HrmPerformancePlanRespVO } from '@/api/hrm/performance/plan'
import { DICT_TYPE } from '@/utils/constants'
import { formatHrmDateRange, formatHrmPerformancePlanCycle } from '@/views/hrm/utils'

defineOptions({ name: 'HrmPerformancePlanDetailsHeader' })

defineProps<{
  plan: Partial<HrmPerformancePlanRespVO>
  loading: boolean
}>()

const emit = defineEmits<{
  back: []
}>() // 定义 back 事件
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between gap-16px">
      <div class="flex min-w-0 items-start gap-10px">
        <ElButton link title="返回" @click="emit('back')">
          <Icon icon="ep:arrow-left" />
        </ElButton>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-10px">
            <span class="break-all text-xl font-bold">{{ plan.name }}</span>
            <DictTag
              v-if="plan.status != null"
              :type="DICT_TYPE.HRM_PERFORMANCE_PLAN_STATUS"
              :value="plan.status"
            />
            <DictTag
              v-if="plan.stageType != null"
              :type="DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS"
              :value="plan.stageType"
            />
          </div>
          <div class="mt-6px text-sm text-[var(--el-text-color-secondary)]">
            计划编号：{{ plan.id }}
          </div>
        </div>
      </div>
      <div>
        <slot></slot>
      </div>
    </div>
    <ContentWrap class="mt-10px">
      <ElDescriptions :column="5" direction="vertical">
        <ElDescriptionsItem label="考核周期">
          {{ formatHrmPerformancePlanCycle(plan) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="起止日期">
          {{ formatHrmDateRange(plan.startTime, plan.endTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="考核模板">
          {{ plan.assessmentTemplateName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="参评人数">{{ plan.employeeCount || 0 }}</ElDescriptionsItem>
        <ElDescriptionsItem label="完成人数">{{ plan.finishedCount || 0 }}</ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>
  </div>
</template>
