<!-- 合同详情：详细资料 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '@/api/crm/contract'

import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ContractDetailsInfo' })
defineProps<{
  contract: CrmContractRespVO
}>()

const activeNames = ref(['contractInfo', 'systemInfo'])
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="contractInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="合同编号">{{ contract.no }}</ElDescriptionsItem>
          <ElDescriptionsItem label="合同名称">{{ contract.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户名称">{{ contract.customerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="商机名称">{{ contract.businessName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="合同金额（元）">
            {{ formatYuan(contract.totalPrice) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="下单时间">
            {{ formatDateTime(contract.orderDate) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="合同开始时间">
            {{ formatDateTime(contract.startTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="合同结束时间">
            {{ formatDateTime(contract.endTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="客户签约人">
            {{ contract.signContactName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="公司签约人">
            {{ contract.signUserName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">
            {{ contract.remark }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="合同状态">
            <DictTag :type="DICT_TYPE.CRM_AUDIT_STATUS" :value="contract.auditStatus" />
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">{{ contract.ownerUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进时间">
            {{ formatDateTime(contract.contactLastTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">{{ contract.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(contract.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(contract.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
