<!-- 联系人详情：头部概要 -->
<script lang="ts" setup>
import type { CrmContactRespVO } from '@/api/crm/contact'

import { formatDateTime } from '@/utils/date'

const { contact } = defineProps<{ contact: Partial<CrmContactRespVO> }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ contact.name }}</span>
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
      <ElDescriptionsItem label="客户名称">{{ contact.customerName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="职务">{{ contact.post }}</ElDescriptionsItem>
      <ElDescriptionsItem label="手机">{{ contact.mobile }}</ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(contact.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
