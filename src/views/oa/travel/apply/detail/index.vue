<!-- 出差申请详情页 -->
<script setup lang="ts">
import type { OaTravelApplyRespVO } from '@/api/oa/travel/apply'
import { getTravelApply } from '@/api/oa/travel/apply'
import { AreaCascader } from '@/views/system/area/components'
import { formatDate, formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaTravelApplyDetail' })

const props = defineProps<{ id?: number | string }>() // 单据编号，列表弹窗与 BPM 业务表单共用
const loading = ref(false)
const detail = ref<Partial<OaTravelApplyRespVO>>({ items: [], fileUrls: [] })

/** 查询详情 */
async function getInfo() {
  detail.value = { items: [], fileUrls: [] }
  if (!props.id) {
    return
  }
  loading.value = true
  try {
    detail.value = await getTravelApply(props.id as number)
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
    <!-- 单据信息 -->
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

      <ElDescriptionsItem label="出差事由" :span="3">{{ detail.reason }}</ElDescriptionsItem>
      <ElDescriptionsItem label="开始日期">
        {{ formatDateTime(detail.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束日期">
        {{ formatDateTime(detail.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="出差天数">{{ detail.days }}</ElDescriptionsItem>
      <ElDescriptionsItem label="同行人">{{ detail.companion }}</ElDescriptionsItem>
      <ElDescriptionsItem label="预计费用">{{ detail.estimatedPrice }}</ElDescriptionsItem>
      <ElDescriptionsItem label="报销状态">
        <DictTag :type="DICT_TYPE.OA_REIMBURSE_STATUS" :value="detail.reimburseStatus ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="备注" :span="3">{{ detail.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="3">
        <FileUpload :model-value="detail.fileUrls || []" disabled :show-description="false" />
      </ElDescriptionsItem>
    </ElDescriptions>
    <!-- 行程明细 -->
    <div class="mb-12px mt-20px font-bold">行程明细</div>
    <ElTable :data="detail.items" border>
      <ElTableColumn type="index" label="序号" width="60" align="center" />
      <ElTableColumn label="出发城市" min-width="180">
        <template #default="{ row }">
          <AreaCascader
            :model-value="row.departureAreaId"
            disabled
            check-strictly
            class="!w-full"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="到达城市" min-width="180">
        <template #default="{ row }">
          <AreaCascader :model-value="row.arrivalAreaId" disabled check-strictly class="!w-full" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="开始日期" width="120">
        <template #default="{ row }">{{ formatDate(row.startTime, 'YYYY-MM-DD') }}</template>
      </ElTableColumn>
      <ElTableColumn label="结束日期" width="120">
        <template #default="{ row }">{{ formatDate(row.endTime, 'YYYY-MM-DD') }}</template>
      </ElTableColumn>
      <ElTableColumn label="交通方式" width="140">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_TRANSPORT_TYPE" :value="row.transportType ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" prop="remark" min-width="180" />
    </ElTable>
  </div>
</template>
