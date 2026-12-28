<!-- 回款计划详情：详细资料 -->
<script lang="ts" setup>
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

const { receivablePlan } = defineProps<{
  receivablePlan: CrmReceivablePlanRespVO
}>()

const activeNames = ref(['basicInfo', 'systemInfo'])
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="期数">{{ receivablePlan.period }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户名称">
            {{ receivablePlan.customerName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="合同编号">
            {{ receivablePlan.contractNo }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="计划回款金额">
            {{ formatYuan(receivablePlan.price) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="计划回款日期">
            {{ formatDate(receivablePlan.returnTime, 'YYYY-MM-DD') }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="计划回款方式">
            <DictTag
              :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE"
              :value="receivablePlan.returnType ?? ''"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="提前几天提醒">
            {{ receivablePlan.remindDays }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ receivablePlan.remark }}</ElDescriptionsItem>
          <ElDescriptionsItem label="实际回款金额">
            <ElText v-if="receivablePlan.receivable">
              {{ formatYuan(receivablePlan.receivable.price) }}
            </ElText>
            <ElText v-else>{{ formatYuan(0) }}</ElText>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="未回款金额">
            <ElText v-if="receivablePlan.receivable">
              {{ formatYuan(receivablePlan.price - receivablePlan.receivable.price) }}
            </ElText>
            <ElText v-else>{{ formatYuan(receivablePlan.price) }}</ElText>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="实际回款日期">
            {{ formatDate(receivablePlan.receivable?.returnTime, 'YYYY-MM-DD') }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">
            {{ receivablePlan.ownerUserName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">
            {{ receivablePlan.creatorName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(receivablePlan.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(receivablePlan.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
