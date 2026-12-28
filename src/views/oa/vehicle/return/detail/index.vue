<!-- 还车申请详情页 -->
<script setup lang="ts">
import type { OaVehicleReturnRespVO } from '@/api/oa/vehicle/return'
import { getVehicleReturn } from '@/api/oa/vehicle/return'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaVehicleReturnBusinessDetail' })

const props = defineProps<{ id?: number | string }>()
const { query } = useRoute() // 查询参数
const detailLoading = ref(false) // 详情加载中
const detailData = ref<Partial<OaVehicleReturnRespVO>>({ fileUrls: [] }) // 申请详情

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
    detailData.value = await getVehicleReturn(id as number)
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
    <!-- 还车信息 -->
    <ElDescriptions v-loading="detailLoading" :column="2" border>
      <ElDescriptionsItem label="还车申请单号">{{ detailData.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="用车申请单号">{{ detailData.applyNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="车牌号">{{ detailData.vehicleNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="实际出车时间">
        {{ formatDateTime(detailData.actualStartTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="实际出车地点">
        {{ detailData.startLocation }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用车事由">{{ detailData.reason }}</ElDescriptionsItem>
      <ElDescriptionsItem label="随行人">{{ detailData.passenger }}</ElDescriptionsItem>
      <ElDescriptionsItem label="实际回车时间">
        {{ formatDateTime(detailData.actualReturnTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="实际回车地点">
        {{ detailData.returnLocation }}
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
      <ElDescriptionsItem label="还车说明" :span="2">
        {{ detailData.remark }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="2">
        <FileUpload :model-value="detailData.fileUrls || []" disabled :show-description="false" />
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
