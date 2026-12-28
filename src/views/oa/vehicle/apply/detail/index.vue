<!-- 用车申请详情页 -->
<script setup lang="ts">
import type { OaVehicleApplyRespVO } from '@/api/oa/vehicle/apply'
import { getVehicleApply } from '@/api/oa/vehicle/apply'
import { getDictLabel } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaVehicleApplyBusinessDetail' })

const props = defineProps<{ id?: number | string }>()
const { query } = useRoute() // 查询参数
const detailLoading = ref(false) // 详情加载中
const detailData = ref<Partial<OaVehicleApplyRespVO>>({ fileUrls: [] }) // 申请详情

/** 获得申请详情 */
async function getInfo() {
  const id = props.id || query.id
  if (!id) {
    return
  }
  detailLoading.value = true
  detailData.value = { fileUrls: [] }
  try {
    // 查询申请详情，BPM 通过业务编号传入 id
    detailData.value = await getVehicleApply(id as number)
  } finally {
    detailLoading.value = false
  }
}

watch(
  () => props.id || query.id,
  () => {
    getInfo()
  },
  { immediate: true }
)
</script>

<template>
  <ContentWrap>
    <!-- 申请信息 -->
    <ElDescriptions v-loading="detailLoading" :column="2" border>
      <ElDescriptionsItem label="申请单号">{{ detailData.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="车牌号">{{ detailData.vehicleNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="预计出车时间">
        {{ formatDateTime(detailData.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="预计回车时间">
        {{ formatDateTime(detailData.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="出车地点">{{ detailData.startLocation }}</ElDescriptionsItem>
      <ElDescriptionsItem label="预计回车地点">{{ detailData.endLocation }}</ElDescriptionsItem>
      <ElDescriptionsItem label="用车事由" :span="2">
        {{ detailData.reason }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="审批状态">
        <ElTag v-if="detailData.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </ElTag>
        <DictTag
          v-else-if="detailData.status !== undefined"
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="还车状态">
        {{ getDictLabel(DICT_TYPE.OA_VEHICLE_RETURN_STATUS, detailData.returnStatus) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="备注" :span="2">{{ detailData.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="2">
        <FileUpload :model-value="detailData.fileUrls || []" disabled :show-description="false" />
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
