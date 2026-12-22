<!-- 联系人详情：详细资料 -->
<script lang="ts" setup>
import type { CrmContactRespVO } from '@/api/crm/contact'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const { contact } = defineProps<{
  contact: Partial<CrmContactRespVO>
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
          <ElDescriptionsItem label="姓名">{{ contact.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户名称">{{ contact.customerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="手机">{{ contact.mobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="电话">{{ contact.telephone }}</ElDescriptionsItem>
          <ElDescriptionsItem label="邮箱">{{ contact.email }}</ElDescriptionsItem>
          <ElDescriptionsItem label="QQ">{{ contact.qq }}</ElDescriptionsItem>
          <ElDescriptionsItem label="微信">{{ contact.wechat }}</ElDescriptionsItem>
          <ElDescriptionsItem label="地址">
            {{ contact.areaName }} {{ contact.detailAddress }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="职务">{{ contact.post }}</ElDescriptionsItem>
          <ElDescriptionsItem label="直属上级">{{ contact.parentName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="关键决策人">
            <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="contact.master ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="性别">
            <DictTag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="contact.sex ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="下次联系时间">
            {{ formatDateTime(contact.contactNextTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ contact.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">{{ contact.ownerUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进记录">
            {{ contact.contactLastContent }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进时间">
            {{ formatDateTime(contact.contactLastTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">{{ contact.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(contact.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(contact.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
