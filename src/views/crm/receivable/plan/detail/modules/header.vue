<!-- 回款计划详情：头部概要 -->
<script lang="ts" setup>
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { formatYuan } from '@/utils'
import { formatDateTime } from '@/utils/date'

const { receivablePlan } = defineProps<{ receivablePlan: CrmReceivablePlanRespVO }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">第 {{ receivablePlan.period }} 期</span>
          </ElRow>
        </ElCol>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <slot></slot>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <ElDescriptions :column="5" direction="vertical">
      <ElDescriptionsItem label="客户名称">
        {{ receivablePlan.customerName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="合同编号">{{ receivablePlan.contractNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="计划回款金额">
        {{ formatYuan(receivablePlan.price) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="计划回款日期">
        {{ formatDateTime(receivablePlan.returnTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="实际回款金额">
        <ElText v-if="receivablePlan.receivable">
          {{ formatYuan(receivablePlan.receivable.price) }}
        </ElText>
        <ElText v-else>{{ formatYuan(0) }}</ElText>
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
