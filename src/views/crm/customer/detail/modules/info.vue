<!-- 客户详情：详细资料 -->
<script lang="ts" setup>
import type { CrmCustomerRespVO } from '@/api/crm/customer'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'CrmCustomerDetailsInfo' })
const { customer } = defineProps<{
  customer: Partial<CrmCustomerRespVO> // 客户明细
}>()

const activeNames = ref(['basicInfo', 'systemInfo'])
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames" class="">
      <ElCollapseItem name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="客户名称">
            {{ customer.name }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="客户来源">
            <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="customer.source ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="手机">{{ customer.mobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="电话">{{ customer.telephone }}</ElDescriptionsItem>
          <ElDescriptionsItem label="邮箱">{{ customer.email }}</ElDescriptionsItem>
          <ElDescriptionsItem label="地址">
            {{ customer.areaName }} {{ customer.detailAddress }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="QQ">{{ customer.qq }}</ElDescriptionsItem>
          <ElDescriptionsItem label="微信">{{ customer.wechat }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户行业">
            <DictTag :type="DICT_TYPE.CRM_CUSTOMER_INDUSTRY" :value="customer.industryId ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="客户级别">
            <DictTag :type="DICT_TYPE.CRM_CUSTOMER_LEVEL" :value="customer.level ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="下次联系时间">
            {{ formatDateTime(customer.contactNextTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ customer.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">{{ customer.ownerUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进记录">
            {{ customer.contactLastContent }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进时间">
            {{ formatDateTime(customer.contactLastTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">{{ customer.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(customer.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(customer.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>

<style lang="scss" scoped></style>
