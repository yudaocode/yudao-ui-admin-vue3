<!-- 领用申请详情页 -->
<script setup lang="ts">
import type { OaSupplyApplyRespVO } from '@/api/oa/supply/apply'
import { getSupplyApply } from '@/api/oa/supply/apply'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

defineOptions({ name: 'OaSupplyApplyBusinessDetail' })

const props = defineProps<{ id?: number | string }>()
const route = useRoute() // 路由
const detailLoading = ref(false) // 详情加载中
const detailData = ref<Partial<OaSupplyApplyRespVO>>({ items: [], fileUrls: [] }) // 申请详情

/** 获得申请详情 */
async function getInfo() {
  const id = props.id || route.query.id
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getSupplyApply(id as number)
  } finally {
    detailLoading.value = false
  }
}

watch(
  () => props.id || route.query.id,
  () => {
    getInfo()
  },
  { immediate: true }
)
</script>

<template>
  <ContentWrap>
    <ElDescriptions v-loading="detailLoading" :column="2" border>
      <ElDescriptionsItem label="单据编号">{{ detailData.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="单据状态">
        <ElTag v-if="detailData.status === -1" type="info">未提交</ElTag>
        <DictTag
          v-else-if="detailData.status !== undefined"
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请人">{{ detailData.creatorName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="申请部门">{{ detailData.deptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="领用日期">
        {{ formatDate(detailData.applyTime, 'YYYY-MM-DD') }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="使用类型">
        <DictTag
          v-if="detailData.useType !== undefined"
          :type="DICT_TYPE.OA_SUPPLY_USE_TYPE"
          :value="detailData.useType"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="领取方式">
        <DictTag
          v-if="detailData.pickupMethod !== undefined"
          :type="DICT_TYPE.OA_SUPPLY_PICKUP_METHOD"
          :value="detailData.pickupMethod"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="申请事由" :span="2">
        {{ detailData.reason }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="备注" :span="2">{{ detailData.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="2">
        <FileUpload :model-value="detailData.fileUrls || []" disabled :show-description="false" />
      </ElDescriptionsItem>
    </ElDescriptions>
    <!-- 领用明细 -->
    <div class="mb-3 mt-5 font-bold">领用明细</div>
    <ElTable :data="detailData.items" border show-overflow-tooltip>
      <ElTableColumn type="index" label="序号" width="60" align="center" />
      <ElTableColumn label="物品名称" prop="itemName" min-width="160" />
      <ElTableColumn label="规格型号" prop="model" min-width="120" />
      <ElTableColumn label="计量单位" prop="unit" width="90" align="center" />
      <ElTableColumn label="管理类型" width="110" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SUPPLY_MANAGE_TYPE" :value="row.manageType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="领用数量" prop="applyQuantity" width="140" />
    </ElTable>
  </ContentWrap>
</template>
