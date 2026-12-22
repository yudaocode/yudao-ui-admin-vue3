<!-- 回款详情：详细资料 -->
<script lang="ts" setup>
import type { CrmReceivableRespVO } from '@/api/crm/receivable'

import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

const { receivable } = defineProps<{
  receivable: Partial<CrmReceivableRespVO>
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
          <ElDescriptionsItem label="回款编号">{{ receivable.no }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户名称">
            {{ receivable.customerName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="合同编号">
            {{ receivable.contract?.no }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="回款日期">
            {{ formatDate(receivable.returnTime, 'YYYY-MM-DD') }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="回款金额">
            {{ formatYuan(receivable.price) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="回款方式">
            <DictTag
              :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE"
              :value="receivable.returnType ?? ''"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ receivable.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">
            {{ receivable.ownerUserName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">
            {{ receivable.creatorName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(receivable.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(receivable.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
