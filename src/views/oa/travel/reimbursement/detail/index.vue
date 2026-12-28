<!-- 差旅报销详情页 -->
<script setup lang="ts">
import type { OaTravelReimbursementRespVO } from '@/api/oa/travel/reimbursement'
import { getTravelReimbursement } from '@/api/oa/travel/reimbursement'
import { formatDate, formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaTravelReimbursementDetail' })

const props = defineProps<{ id?: number | string }>() // 单据编号，列表弹窗与 BPM 业务表单共用
const loading = ref(false) // 详情加载中
const detail = ref<Partial<OaTravelReimbursementRespVO>>({ items: [], fileUrls: [] }) // 差旅报销信息

/** 查询详情 */
async function getInfo() {
  detail.value = { items: [], fileUrls: [] }
  if (!props.id) {
    return
  }
  loading.value = true
  try {
    detail.value = await getTravelReimbursement(props.id as number)
  } finally {
    loading.value = false
  }
}

watch(
  () => props.id,
  () => {
    getInfo()
  },
  { immediate: true }
)
</script>

<template>
  <div v-loading="loading">
    <ElDescriptions :column="3" border>
      <ElDescriptionsItem label="单据编号">{{ detail.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="申请人">{{ detail.creatorName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="申请部门">{{ detail.deptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="单据状态">
        <ElTag v-if="detail.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </ElTag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detail.status ?? ''"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间" :span="2">
        {{ formatDateTime(detail.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="关联出差申请" :span="3">
        {{ detail.travelApplyNo }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="出差事由" :span="3">{{ detail.reason }}</ElDescriptionsItem>
      <ElDescriptionsItem label="开始日期">
        {{ formatDateTime(detail.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束日期">
        {{ formatDateTime(detail.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="出差天数">{{ detail.days }}</ElDescriptionsItem>
      <ElDescriptionsItem label="报销总金额">{{ detail.totalPrice }}</ElDescriptionsItem>
      <ElDescriptionsItem label="支付状态" :span="2">
        <DictTag :type="DICT_TYPE.OA_PAY_STATUS" :value="detail.payStatus ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="备注" :span="3">{{ detail.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="3">
        <FileUpload :model-value="detail.fileUrls || []" disabled :show-description="false" />
      </ElDescriptionsItem>
    </ElDescriptions>
    <!-- 费用明细 -->
    <div class="mb-12px mt-20px font-bold">费用明细</div>
    <ElTable :data="detail.items" border>
      <ElTableColumn type="index" label="序号" width="60" align="center" />
      <ElTableColumn label="费用类型" width="140">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_EXPENSE_TYPE" :value="row.expenseType ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="发生日期" width="120">
        <template #default="{ row }">{{ formatDate(row.expenseTime, 'YYYY-MM-DD') }}</template>
      </ElTableColumn>
      <ElTableColumn label="出发地" prop="departureCity" min-width="150" />
      <ElTableColumn label="到达地" prop="arrivalCity" min-width="150" />
      <ElTableColumn label="金额(元)" prop="price" width="130" align="right" />
      <ElTableColumn label="费用说明" prop="description" min-width="180" />
    </ElTable>
  </div>
</template>
