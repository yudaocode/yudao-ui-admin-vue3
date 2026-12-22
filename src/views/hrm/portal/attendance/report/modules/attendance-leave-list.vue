<script lang="ts" setup>
import type { HrmAttendanceLeaveRespVO } from '@/api/hrm/portal/attendance/leave'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import {
  cancelMyAttendanceLeave,
  getMyAttendanceLeaveList
} from '@/api/hrm/portal/attendance/leave'

import AttendanceLeaveForm from '../../leave/attendance-leave-form.vue'

defineOptions({ name: 'HrmPortalAttendanceLeaveList' })

const message = useMessage() // 消息弹窗
const router = useRouter() // 路由
const loading = ref(false) // 加载中
const list = ref<HrmAttendanceLeaveRespVO[]>([]) // 列表数据
const formRef = ref<InstanceType<typeof AttendanceLeaveForm>>() // 表单 Ref

const emit = defineEmits<{
  changed: []
}>() // 定义 changed 事件

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getMyAttendanceLeaveList()
  } finally {
    loading.value = false
  }
}

/** 打开请假申请表单 */
function openCreate() {
  formRef.value?.open()
}

/** 取消请假申请 */
async function handleCancel(id?: number) {
  if (!id) {
    return
  }
  let reason: string
  try {
    const { value } = await message.prompt('请输入取消原因', '取消请假申请')
    reason = value
  } catch {
    return
  }
  if (!reason.trim()) {
    message.warning('请输入取消原因')
    return
  }
  await cancelMyAttendanceLeave(id, reason)
  message.success('请假申请已取消')
  await handleRefresh()
  emit('changed')
}

/** 打开流程详情 */
function openProcessDetail(processInstanceId?: string) {
  if (!processInstanceId) {
    return
  }
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: processInstanceId }
  })
}

defineExpose({ refresh: handleRefresh, openCreate })
</script>

<template>
  <div class="mb-12px mt-24px text-15px text-[var(--el-text-color-primary)] font-600">
    我的请假申请
  </div>
  <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" stripe>
    <ElTableColumn label="请假类型" align="center" width="110">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.HRM_ATTENDANCE_LEAVE_TYPE" :value="scope.row.type" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="开始时间" align="center" width="170">
      <template #default="scope">{{ formatDateTime(scope.row.startTime) }}</template>
    </ElTableColumn>
    <ElTableColumn label="结束时间" align="center" width="170">
      <template #default="scope">{{ formatDateTime(scope.row.endTime) }}</template>
    </ElTableColumn>
    <ElTableColumn label="请假天数" align="center" prop="day" width="100">
      <template #default="scope">{{ scope.row.day }} 天</template>
    </ElTableColumn>
    <ElTableColumn label="请假事由" align="center" prop="reason" min-width="160" />
    <ElTableColumn label="审批状态" align="center" width="110">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="scope.row.approvalStatus" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="操作" align="center" width="150" fixed="right">
      <template #default="scope">
        <ElButton
          v-if="scope.row.processInstanceId"
          link
          type="primary"
          @click="openProcessDetail(scope.row.processInstanceId)"
        >
          审批进度
        </ElButton>
        <ElButton
          v-if="scope.row.approvalStatus === BpmProcessInstanceStatus.RUNNING"
          v-hasPermi="['hrm:portal:attendance:leave']"
          link
          type="danger"
          @click="handleCancel(scope.row.id)"
        >
          取消
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>

  <AttendanceLeaveForm ref="formRef" @success="handleRefresh" />
</template>
