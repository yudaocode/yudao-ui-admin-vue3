<script lang="ts" setup>
import type { ImRtcCallManagerRespVO, ImRtcParticipantManagerRespVO } from '@/api/im/manager/rtc'

import { getManagerRtcCallParticipantList } from '@/api/im/manager/rtc'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'
import { resolveCallDuration } from '@/views/im/utils'

defineOptions({ name: 'ImRtcCallDetail' })

const drawerVisible = ref(false)
const detailData = ref<ImRtcCallManagerRespVO>({} as ImRtcCallManagerRespVO)
const loading = ref(false)
const participants = ref<ImRtcParticipantManagerRespVO[]>([])

const duration = computed(() =>
  resolveCallDuration(detailData.value.acceptTime, detailData.value.endTime)
) // 通话时长（接通到结束）；未接通为空

/** 打开详情，加载参与者列表 */
async function open(row: ImRtcCallManagerRespVO) {
  detailData.value = row
  drawerVisible.value = true
  loading.value = true
  try {
    participants.value = await getManagerRtcCallParticipantList(row.id)
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" title="通话记录详情" size="900px" :destroy-on-close="true">
    <!-- 基础信息 -->
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="业务通话编号">{{ detailData.room }}</ElDescriptionsItem>
      <ElDescriptionsItem label="发起人">
        {{ detailData.inviterNickname }} ({{ detailData.inviterUserId }})
      </ElDescriptionsItem>
      <ElDescriptionsItem label="会话类型">
        <DictTag
          :type="DICT_TYPE.IM_RTC_CALL_CONVERSATION_TYPE"
          :value="detailData.conversationType"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="群">
        <span v-if="detailData.groupId">
          {{ detailData.groupName }} ({{ detailData.groupId }})
        </span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="媒体类型">
        <DictTag :type="DICT_TYPE.IM_RTC_CALL_MEDIA_TYPE" :value="detailData.mediaType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="通话状态">
        <DictTag :type="DICT_TYPE.IM_RTC_CALL_STATUS" :value="detailData.status" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束原因">
        <DictTag
          v-if="detailData.endReason"
          :type="DICT_TYPE.IM_RTC_CALL_END_REASON"
          :value="detailData.endReason"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发起时间">
        {{ formatDateTime(detailData.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="接通时间">
        {{ formatDateTime(detailData.acceptTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束时间">
        {{ formatDateTime(detailData.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="通话时长">{{ duration }}</ElDescriptionsItem>
    </ElDescriptions>

    <!-- 参与者列表 -->
    <div class="mt-20px mb-15px font-bold">参与者列表</div>
    <ElTable v-loading="loading" :data="participants" border>
      <ElTableColumn label="用户编号" prop="userId" width="120" align="center" />
      <ElTableColumn label="昵称" prop="userNickname" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ row.userNickname }}</template>
      </ElTableColumn>
      <ElTableColumn label="参与角色" prop="role" width="120" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_PARTICIPANT_ROLE" :value="row.role" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="参与状态" prop="status" width="120" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_PARTICIPANT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="被邀请时间"
        prop="inviteTime"
        width="170"
        align="center"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="接听时间"
        prop="acceptTime"
        width="170"
        align="center"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="离开时间"
        prop="leaveTime"
        width="170"
        align="center"
        :formatter="dateTimeColumnFormatter"
      />
    </ElTable>
  </ElDrawer>
</template>
