<!-- 商机详情：详细资料 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '@/api/crm/business'

import { formatYuan } from '@/utils'
import { formatDateTime } from '@/utils/date'

const { business } = defineProps<{
  business: Partial<CrmBusinessRespVO>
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
          <ElDescriptionsItem label="商机姓名">{{ business.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户名称">{{ business.customerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="商机金额（元）">
            {{ formatYuan(business.totalPrice) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="预计成交日期">
            {{ formatDateTime(business.dealTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="下次联系时间">
            {{ formatDateTime(business.contactNextTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="商机状态组">
            {{ business.statusTypeName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="商机阶段">{{ business.statusName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ business.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">{{ business.ownerUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进时间">
            {{ formatDateTime(business.contactLastTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">{{ business.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(business.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(business.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
