<!-- 合同详情：头部概要 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '@/api/crm/contract'

import { formatYuan } from '@/utils'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ContractDetailsHeader' })
defineProps<{ contract: CrmContractRespVO }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ contract.name }}</span>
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
        {{ contract.customerName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="合同金额（元）">
        {{ formatYuan(contract.totalPrice) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="下单时间">
        {{ formatDateTime(contract.orderDate) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="回款金额（元）">
        {{ formatYuan(contract.totalReceivablePrice) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="负责人">
        {{ contract.ownerUserName }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
