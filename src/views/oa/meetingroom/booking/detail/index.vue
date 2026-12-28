<!-- 会议室预定详情页 -->
<script setup lang="ts">
import type { OaMeetingRoomBookingRespVO } from '@/api/oa/meetingroom/booking'
import { getMeetingRoomBooking } from '@/api/oa/meetingroom/booking'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaMeetingRoomBookingBusinessDetail' })

const props = defineProps<{ id?: number | string }>()
const route = useRoute() // 路由
const detailLoading = ref(false) // 详情加载中
const detailData = ref<Partial<OaMeetingRoomBookingRespVO>>({
  attendeeUserIds: [],
  fileUrls: []
}) // 预定详情

/** 获得预定详情 */
async function getInfo() {
  const id = props.id || route.query.id
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getMeetingRoomBooking(id as number)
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
    <!-- 会议室预定信息 -->
    <ElDescriptions v-loading="detailLoading" :column="2" border>
      <ElDescriptionsItem label="预定单号">{{ detailData.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="会议室">{{ detailData.roomName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="位置">{{ detailData.roomLocation }}</ElDescriptionsItem>
      <ElDescriptionsItem label="会议室类型">
        <DictTag
          v-if="detailData.roomType !== undefined"
          :type="DICT_TYPE.OA_MEETING_ROOM_TYPE"
          :value="detailData.roomType"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="会议主题">{{ detailData.title }}</ElDescriptionsItem>
      <ElDescriptionsItem label="申请人">{{ detailData.creatorName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="申请部门">{{ detailData.deptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="主持人">{{ detailData.moderatorName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="开始时间">
        {{ formatDateTime(detailData.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束时间">
        {{ formatDateTime(detailData.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="参会人">
        {{ detailData.attendeeNames?.join('、') }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="提醒方式">
        <DictTag
          v-if="detailData.reminderType !== undefined"
          :type="DICT_TYPE.OA_MEETING_ROOM_REMINDER_TYPE"
          :value="detailData.reminderType"
        />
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
      <ElDescriptionsItem label="使用状态">
        <DictTag
          v-if="detailData.useStatus !== undefined"
          :type="DICT_TYPE.OA_MEETING_ROOM_USE_STATUS"
          :value="detailData.useStatus"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="需要审批">
        <DictTag
          v-if="detailData.needApproval != null"
          :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
          :value="detailData.needApproval"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="会议内容">{{ detailData.description }}</ElDescriptionsItem>
      <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="2">
        <FileUpload :model-value="detailData.fileUrls" disabled :show-description="false" />
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
</template>
