<!-- 商机详情：头部概要 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '@/api/crm/business'

import { formatYuan } from '@/utils'
import { formatDateTime } from '@/utils/date'

const { business } = defineProps<{ business: Partial<CrmBusinessRespVO> }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ business.name }}</span>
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
      <ElDescriptionsItem label="客户名称">{{ business.customerName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="商机金额（元）">
        {{ formatYuan(business.totalPrice) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="商机组">{{ business.statusTypeName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="负责人">{{ business.ownerUserName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(business.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
