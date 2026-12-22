<!-- 线索详情：头部概要 -->
<script lang="ts" setup>
import type { CrmClueRespVO } from '@/api/crm/clue'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'CrmClueDetailsHeader' })
defineProps<{
  clue: Partial<CrmClueRespVO> // 线索信息
  loading: boolean // 加载中
}>()
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between">
      <div>
        <!-- 左上：线索基本信息 -->
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ clue.name }}</span>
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
      <ElDescriptionsItem label="线索来源">
        <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="clue.source ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="手机"> {{ clue.mobile }} </ElDescriptionsItem>
      <ElDescriptionsItem label="负责人">
        {{ clue.ownerUserName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(clue.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
