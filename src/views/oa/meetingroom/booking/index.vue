<!-- 会议室预定列表页 -->
<script setup lang="ts">
import type { OaMeetingRoomBookingRespVO } from '@/api/oa/meetingroom/booking'
import type { FormInstance } from 'element-plus'
import {
  cancelMeetingRoomBooking,
  deleteMeetingRoomBooking,
  finishMeetingRoomBooking,
  getMeetingRoomBookingPage,
  startMeetingRoomBooking,
  submitMeetingRoomBooking
} from '@/api/oa/meetingroom/booking'
import { UserDialogSelect } from '@/views/system/user/components'
import { DeptSelect } from '@/views/system/dept/components'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { BpmProcessInstanceStatus, DICT_TYPE, OaMeetingRoomUseStatus } from '@/utils/constants'

import OaMeetingRoomBookingDetail from './modules/oa-meeting-room-booking-detail.vue'
import OaMeetingRoomBookingForm from './modules/oa-meeting-room-booking-form.vue'

defineOptions({ name: 'OaMeetingRoomBooking' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()
const loading = ref(true)
const list = ref<OaMeetingRoomBookingRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  deptId: undefined as number | undefined,
  no: undefined as string | undefined,
  roomName: undefined as string | undefined,
  title: undefined as string | undefined,
  moderatorName: undefined as string | undefined,
  status: undefined as number | undefined,
  useStatus: undefined as number | undefined,
  startTime: [],
  endTime: [],
  creator: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaMeetingRoomBookingForm>>()
const detailRef = ref<InstanceType<typeof OaMeetingRoomBookingDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMeetingRoomBookingPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑会议室预定 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看会议室预定详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除会议室预定 */
async function handleDelete(id: number) {
  try {
    // 1. 删除确认
    await message.delConfirm()
  } catch {
    return
  }
  // 2. 发起删除
  await deleteMeetingRoomBooking(id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 提交预定 */
async function handleSubmit(id: number) {
  try {
    // 1. 操作确认
    await message.confirm('确定提交这条会议室预定吗？')
  } catch {
    return
  }
  // 2. 更新状态并刷新列表
  await submitMeetingRoomBooking(id)
  message.success('提交成功')
  await handleRefresh()
}

/** 取消预定 */
async function handleCancel(id: number) {
  try {
    // 1. 操作确认
    await message.confirm('确定取消这条会议室预定吗？')
  } catch {
    return
  }
  // 2. 更新状态并刷新列表
  await cancelMeetingRoomBooking(id)
  message.success('取消成功')
  await handleRefresh()
}

/** 开始使用预定 */
async function handleStart(id: number) {
  try {
    // 1. 操作确认
    await message.confirm('确定开始使用这条会议室预定吗？')
  } catch {
    return
  }
  // 2. 更新状态并刷新列表
  await startMeetingRoomBooking(id)
  message.success('开始使用成功')
  await handleRefresh()
}

/** 完成使用预定 */
async function handleFinish(id: number) {
  try {
    // 1. 操作确认
    await message.confirm('确定完成使用这条会议室预定吗？')
  } catch {
    return
  }
  // 2. 更新状态并刷新列表
  await finishMeetingRoomBooking(id)
  message.success('完成使用成功')
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【行政】会议室、车辆管理"
    url="https://doc.iocoder.cn/oa/administration/meeting-vehicle/"
  />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="110px"
      class="-mb-15px"
    >
      <ElFormItem label="单据编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入单据编号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <ElOption label="未提交" :value="BpmProcessInstanceStatus.NOT_START" />
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(
              (item) => item.value !== BpmProcessInstanceStatus.NOT_START
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="会议室名称" prop="roomName">
        <ElInput
          v-model="queryParams.roomName"
          placeholder="请输入会议室名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="会议主题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入会议主题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="主持人" prop="moderatorName">
        <ElInput
          v-model="queryParams.moderatorName"
          placeholder="请输入主持人"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="使用状态" prop="useStatus">
        <ElSelect
          v-model="queryParams.useStatus"
          placeholder="请选择使用状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_USE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="会议开始时间" prop="startTime">
        <ElDatePicker
          v-model="queryParams.startTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="会议结束时间" prop="endTime">
        <ElDatePicker
          v-model="queryParams.endTime"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="创建人" prop="creator">
        <UserDialogSelect v-model="queryParams.creator" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:meeting-room-booking:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="单据编号" prop="no" min-width="220">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="单据状态" prop="status" min-width="110">
        <template #default="{ row }">
          <ElTag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </ElTag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="使用状态" prop="useStatus" min-width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_MEETING_ROOM_USE_STATUS" :value="row.useStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="会议室名称" prop="roomName" min-width="160" show-overflow-tooltip />
      <ElTableColumn label="会议室位置" prop="roomLocation" min-width="160" show-overflow-tooltip />
      <ElTableColumn label="会议室类型" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_MEETING_ROOM_TYPE" :value="row.roomType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="会议主题" prop="title" min-width="180" show-overflow-tooltip />
      <ElTableColumn
        label="会议开始时间"
        prop="startTime"
        min-width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="会议结束时间"
        prop="endTime"
        min-width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="主持人" prop="moderatorName" min-width="120" show-overflow-tooltip />
      <ElTableColumn label="申请人" prop="creatorName" min-width="120" show-overflow-tooltip />
      <ElTableColumn label="申请部门" prop="deptName" min-width="140" show-overflow-tooltip />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        min-width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <ElButton
            v-if="row.processInstanceId"
            link
            type="primary"
            @click="
              router.push({
                name: 'BpmProcessInstanceDetail',
                query: { id: row.processInstanceId }
              })
            "
          >
            进度
          </ElButton>
          <template v-if="row.status === BpmProcessInstanceStatus.NOT_START">
            <ElButton
              v-hasPermi="['oa:meeting-room-booking:update']"
              link
              type="primary"
              @click="handleForm(row.id)"
            >
              修改
            </ElButton>
            <ElButton
              v-hasPermi="['oa:meeting-room-booking:create']"
              link
              type="primary"
              @click="handleSubmit(row.id)"
            >
              提交
            </ElButton>
            <ElButton
              v-hasPermi="['oa:meeting-room-booking:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </ElButton>
          </template>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.APPROVE &&
              row.useStatus === OaMeetingRoomUseStatus.PENDING
            "
            v-hasPermi="['oa:meeting-room-booking:update']"
            link
            type="primary"
            @click="handleStart(row.id)"
          >
            开始
          </ElButton>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.APPROVE &&
              row.useStatus === OaMeetingRoomUseStatus.IN_USE
            "
            v-hasPermi="['oa:meeting-room-booking:update']"
            link
            type="primary"
            @click="handleFinish(row.id)"
          >
            完成
          </ElButton>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.RUNNING ||
              (row.status === BpmProcessInstanceStatus.APPROVE &&
                row.useStatus === OaMeetingRoomUseStatus.PENDING)
            "
            v-hasPermi="['oa:meeting-room-booking:update']"
            link
            type="danger"
            @click="handleCancel(row.id)"
          >
            取消
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <OaMeetingRoomBookingForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <OaMeetingRoomBookingDetail ref="detailRef" />
</template>
