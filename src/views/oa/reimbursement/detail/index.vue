<!-- 费用报销详情页 -->
<script setup lang="ts">
import type { OaReimbursementRespVO } from '@/api/oa/reimbursement'
import { parseId } from '@/utils'

import { getReimbursement } from '@/api/oa/reimbursement'
import { UserSelect } from '@/views/system/user/components'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaReimbursementDetail' })

const props = defineProps<{ id?: number | string }>() // 费用报销编号，BPM 通过业务编号传入
const route = useRoute()
const detailLoading = ref(false)
const detailData = ref<Partial<OaReimbursementRespVO>>({ items: [], fileUrls: [] })

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.params.id || route.query.id)
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getReimbursement(id)
  } finally {
    detailLoading.value = false
  }
}

watch(
  () => props.id || route.params.id || route.query.id,
  () => {
    getInfo()
  },
  { immediate: true }
)
</script>

<template>
  <div v-loading="detailLoading">
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="标题" :span="2"> {{ detailData.title }} </ElDescriptionsItem>
      <ElDescriptionsItem label="紧急程度">
        <DictTag :type="DICT_TYPE.OA_APPLY_URGENCY" :value="detailData.urgency ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="证明人">
        <UserSelect :model-value="detailData.witnessUserId" disabled />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="相关客户"> {{ detailData.customerName }} </ElDescriptionsItem>
      <ElDescriptionsItem label="报销方式">
        <DictTag
          :type="DICT_TYPE.OA_REIMBURSEMENT_PAYMENT_METHOD"
          :value="detailData.paymentMethod ?? ''"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="2">
        <FileUpload :model-value="detailData.fileUrls" disabled :show-description="false" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请原因" :span="2">
        <span class="whitespace-pre-wrap break-words">{{ detailData.reason }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请人"> {{ detailData.creatorName }} </ElDescriptionsItem>
      <ElDescriptionsItem label="申请时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="审批状态">
        <ElTag v-if="detailData.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </ElTag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detailData.status ?? ''"
        />
      </ElDescriptionsItem>
    </ElDescriptions>
    <!-- 报销费用明细 -->
    <ElTable :data="detailData.items" border class="mt-16px">
      <ElTableColumn type="index" label="序号" width="60" />
      <ElTableColumn
        label="费用发生时间"
        prop="expenseTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="费用类型" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_EXPENSE_TYPE" :value="row.expenseType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="费用说明" prop="description" min-width="180" show-overflow-tooltip />
      <ElTableColumn label="票据张数" prop="invoiceCount" width="100" />
      <ElTableColumn label="报销金额" prop="price" width="120" />
    </ElTable>
    <div class="mt-12px text-right">
      票据合计：{{ detailData.invoiceCount }} 张；金额合计：{{ detailData.totalPrice }} 元
    </div>
  </div>
</template>
