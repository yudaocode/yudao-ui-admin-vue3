<!-- 回款详情：详细资料 -->
<script lang="ts" setup>
import type { CrmReceivableRespVO } from '@/api/crm/receivable'

import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

const { receivable } = defineProps<{
  receivable: CrmReceivableRespVO
}>()

const activeNames = ref(['basicInfo', 'systemInfo'])
</script>

<template>
  <ContentWrap>
    <el-collapse v-model="activeNames">
      <el-collapse-item name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <el-descriptions :column="4">
          <el-descriptions-item label="回款编号">{{ receivable.no }}</el-descriptions-item>
          <el-descriptions-item label="客户名称">
            {{ receivable.customerName }}
          </el-descriptions-item>
          <el-descriptions-item label="合同编号">
            {{ receivable.contract?.no }}
          </el-descriptions-item>
          <el-descriptions-item label="回款日期">
            {{ formatDate(receivable.returnTime, 'YYYY-MM-DD') }}
          </el-descriptions-item>
          <el-descriptions-item label="回款金额">
            {{ formatYuan(receivable.price) }}
          </el-descriptions-item>
          <el-descriptions-item label="回款方式">
            <DictTag
              :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE"
              :value="receivable.returnType ?? ''"
            />
          </el-descriptions-item>
          <el-descriptions-item label="备注">{{ receivable.remark }}</el-descriptions-item>
        </el-descriptions>
      </el-collapse-item>
      <el-collapse-item name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <el-descriptions :column="4">
          <el-descriptions-item label="负责人">
            {{ receivable.ownerUserName }}
          </el-descriptions-item>
          <el-descriptions-item label="创建人">
            {{ receivable.creatorName }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDateTime(receivable.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="更新时间">
            {{ formatDateTime(receivable.updateTime) }}
          </el-descriptions-item>
        </el-descriptions>
      </el-collapse-item>
    </el-collapse>
  </ContentWrap>
</template>
