<!-- 合同详情：详细资料 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '@/api/crm/contract'

import { erpPriceInputFormatter } from '@/utils'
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
    <el-collapse v-model="activeNames">
      <el-collapse-item name="contractInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <el-descriptions :column="4">
          <el-descriptions-item label="合同编号">{{ contract.no }}</el-descriptions-item>
          <el-descriptions-item label="合同名称">{{ contract.name }}</el-descriptions-item>
          <el-descriptions-item label="客户名称">{{ contract.customerName }}</el-descriptions-item>
          <el-descriptions-item label="商机名称">{{ contract.businessName }}</el-descriptions-item>
          <el-descriptions-item label="合同金额（元）">
            {{ erpPriceInputFormatter(contract.totalPrice) }}
          </el-descriptions-item>
          <el-descriptions-item label="下单时间">
            {{ formatDateTime(contract.orderDate) }}
          </el-descriptions-item>
          <el-descriptions-item label="合同开始时间">
            {{ formatDateTime(contract.startTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="合同结束时间">
            {{ formatDateTime(contract.endTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="客户签约人">
            {{ contract.signContactName }}
          </el-descriptions-item>
          <el-descriptions-item label="公司签约人">
            {{ contract.signUserName }}
          </el-descriptions-item>
          <el-descriptions-item label="备注">
            {{ contract.remark }}
          </el-descriptions-item>
          <el-descriptions-item label="合同状态">
            <DictTag :type="DICT_TYPE.CRM_AUDIT_STATUS" :value="contract.auditStatus" />
          </el-descriptions-item>
        </el-descriptions>
      </el-collapse-item>
      <el-collapse-item name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <el-descriptions :column="4">
          <el-descriptions-item label="负责人">{{ contract.ownerUserName }}</el-descriptions-item>
          <el-descriptions-item label="最后跟进时间">
            {{ formatDateTime(contract.contactLastTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="">&nbsp;</el-descriptions-item>
          <el-descriptions-item label="">&nbsp;</el-descriptions-item>
          <el-descriptions-item label="创建人">{{ contract.creatorName }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDateTime(contract.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="更新时间">
            {{ formatDateTime(contract.updateTime) }}
          </el-descriptions-item>
        </el-descriptions>
      </el-collapse-item>
    </el-collapse>
  </ContentWrap>
</template>
