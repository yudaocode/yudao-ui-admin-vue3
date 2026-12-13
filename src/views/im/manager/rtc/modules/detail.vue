<script lang="ts" setup>
import type { ImRtcCallManagerRespVO, ImRtcParticipantManagerRespVO } from '@/api/im/manager/rtc'

import { getManagerRtcCallParticipantList } from '@/api/im/manager/rtc'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'
import { resolveCallDuration } from '@/views/im/utils/time'

defineOptions({ name: 'ImRtcCallDetail' })

const drawerVisible = ref(false)
const detailData = ref<ImRtcCallManagerRespVO>({} as ImRtcCallManagerRespVO)
const loading = ref(false)
const participants = ref<ImRtcParticipantManagerRespVO[]>([])

const duration = computed(() =>
  resolveCallDuration(detailData.value.acceptTime, detailData.value.endTime)
) // 通话时长（接通到结束）；未接通显示 -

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

defineExpose({ open })
</script>

<template>
  <el-drawer v-model="drawerVisible" title="通话记录详情" size="900px" :destroy-on-close="true">
    <!-- 基础信息 -->
    <el-descriptions :column="2" border>
      <el-descriptions-item label="编号">{{ detailData.id }}</el-descriptions-item>
      <el-descriptions-item label="业务通话编号">{{ detailData.room }}</el-descriptions-item>
      <el-descriptions-item label="发起人">
        {{ detailData.inviterNickname || '-' }} ({{ detailData.inviterUserId }})
      </el-descriptions-item>
      <el-descriptions-item label="会话类型">
        <DictTag
          :type="DICT_TYPE.IM_RTC_CALL_CONVERSATION_TYPE"
          :value="detailData.conversationType"
        />
      </el-descriptions-item>
      <el-descriptions-item label="群">
        <span v-if="detailData.groupId">
          {{ detailData.groupName || '-' }} ({{ detailData.groupId }})
        </span>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="媒体类型">
        <DictTag :type="DICT_TYPE.IM_RTC_CALL_MEDIA_TYPE" :value="detailData.mediaType" />
      </el-descriptions-item>
      <el-descriptions-item label="通话状态">
        <DictTag :type="DICT_TYPE.IM_RTC_CALL_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item label="结束原因">
        <DictTag
          v-if="detailData.endReason"
          :type="DICT_TYPE.IM_RTC_CALL_END_REASON"
          :value="detailData.endReason"
        />
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="发起时间">{{
        formatDateTime(detailData.startTime)
      }}</el-descriptions-item>
      <el-descriptions-item label="接通时间">
        {{ detailData.acceptTime ? formatDateTime(detailData.acceptTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="结束时间">
        {{ detailData.endTime ? formatDateTime(detailData.endTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="通话时长">{{ duration }}</el-descriptions-item>
    </el-descriptions>

    <!-- 参与者列表 -->
    <div class="mt-20px mb-15px font-bold">参与者列表</div>
    <el-table v-loading="loading" :data="participants" border>
      <el-table-column label="用户编号" prop="userId" width="120" align="center" />
      <el-table-column label="昵称" prop="userNickname" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ row.userNickname || '-' }}</template>
      </el-table-column>
      <el-table-column label="参与角色" prop="role" width="120" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_PARTICIPANT_ROLE" :value="row.role" />
        </template>
      </el-table-column>
      <el-table-column label="参与状态" prop="status" width="120" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_PARTICIPANT_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="被邀请时间"
        prop="inviteTime"
        width="170"
        align="center"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="接听时间" prop="acceptTime" width="170" align="center">
        <template #default="{ row }">
          {{ row.acceptTime ? formatDateTime(row.acceptTime) : '-' }}
        </template>
      </el-table-column>
      <el-table-column label="离开时间" prop="leaveTime" width="170" align="center">
        <template #default="{ row }">
          {{ row.leaveTime ? formatDateTime(row.leaveTime) : '-' }}
        </template>
      </el-table-column>
    </el-table>
  </el-drawer>
</template>
