<!-- 回款计划详情：头部概要 -->
<script lang="ts" setup>
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { erpPriceInputFormatter } from '@/utils'
import { formatDateTime } from '@/utils/date'

const { receivablePlan } = defineProps<{ receivablePlan: CrmReceivablePlanRespVO }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <el-col>
          <el-row>
            <span class="text-xl font-bold">第 {{ receivablePlan.period }} 期</span>
          </el-row>
        </el-col>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <slot></slot>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <el-descriptions :column="5" direction="vertical">
      <el-descriptions-item label="客户名称">
        {{ receivablePlan.customerName }}
      </el-descriptions-item>
      <el-descriptions-item label="合同编号">{{ receivablePlan.contractNo }}</el-descriptions-item>
      <el-descriptions-item label="计划回款金额">
        {{ erpPriceInputFormatter(receivablePlan.price) }}
      </el-descriptions-item>
      <el-descriptions-item label="计划回款日期">
        {{ formatDateTime(receivablePlan.returnTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="实际回款金额">
        <el-text v-if="receivablePlan.receivable">
          {{ erpPriceInputFormatter(receivablePlan.receivable.price) }}
        </el-text>
        <el-text v-else>{{ erpPriceInputFormatter(0) }}</el-text>
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>
</template>
