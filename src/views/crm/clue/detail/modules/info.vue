<!-- 线索详情：详细资料 -->
<script lang="ts" setup>
import type { CrmClueRespVO } from '@/api/crm/clue'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'CrmClueDetailsInfo' })
const { clue } = defineProps<{
  clue: Partial<CrmClueRespVO> // 线索明细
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
          <ElDescriptionsItem label="线索名称">
            {{ clue.name }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="客户来源">
            <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="clue.source ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="手机">{{ clue.mobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="电话">{{ clue.telephone }}</ElDescriptionsItem>
          <ElDescriptionsItem label="邮箱">{{ clue.email }}</ElDescriptionsItem>
          <ElDescriptionsItem label="地址">
            {{ clue.areaName }} {{ clue.detailAddress }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="QQ">{{ clue.qq }}</ElDescriptionsItem>
          <ElDescriptionsItem label="微信">{{ clue.wechat }}</ElDescriptionsItem>
          <ElDescriptionsItem label="客户行业">
            <DictTag :type="DICT_TYPE.CRM_CUSTOMER_INDUSTRY" :value="clue.industryId ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="客户级别">
            <DictTag :type="DICT_TYPE.CRM_CUSTOMER_LEVEL" :value="clue.level ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="下次联系时间">
            {{ formatDateTime(clue.contactNextTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ clue.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="负责人">{{ clue.ownerUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进记录">
            {{ clue.contactLastContent }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="最后跟进时间">
            {{ formatDateTime(clue.contactLastTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="">&nbsp;</ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">{{ clue.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(clue.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="更新时间">
            {{ formatDateTime(clue.updateTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>

<style lang="scss" scoped></style>
