<!-- 合同详情：头部概要 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '@/api/crm/contract'

import { erpPriceInputFormatter } from '@/utils'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ContractDetailsHeader' })
defineProps<{ contract: CrmContractRespVO }>()
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <el-col>
          <el-row>
            <span class="text-xl font-bold">{{ contract.name }}</span>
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
        {{ contract.customerName }}
      </el-descriptions-item>
      <el-descriptions-item label="合同金额（元）">
        {{ erpPriceInputFormatter(contract.totalPrice) }}
      </el-descriptions-item>
      <el-descriptions-item label="下单时间">
        {{ formatDateTime(contract.orderDate) }}
      </el-descriptions-item>
      <el-descriptions-item label="回款金额（元）">
        {{ erpPriceInputFormatter(contract.totalReceivablePrice) }}
      </el-descriptions-item>
      <el-descriptions-item label="负责人">
        {{ contract.ownerUserName }}
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>
</template>
