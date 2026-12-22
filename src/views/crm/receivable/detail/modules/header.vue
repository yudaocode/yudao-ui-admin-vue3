<!-- 回款详情：头部概要 -->
<script lang="ts" setup>
import type { CrmReceivableRespVO } from '@/api/crm/receivable'

import { formatYuan } from '@/utils'
import { formatDateTime } from '@/utils/date'

const { receivable } = defineProps<{ receivable: Partial<CrmReceivableRespVO> }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ receivable.no }}</span>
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
        {{ receivable.customerName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="合同金额">
        {{ formatYuan(receivable.contract?.totalPrice) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="回款日期">
        {{ formatDateTime(receivable.returnTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="回款金额">
        {{ formatYuan(receivable.price) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="负责人">
        {{ receivable.ownerUserName }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
