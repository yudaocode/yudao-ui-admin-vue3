<script setup lang="ts">
import type { OaMeetingRoomRespVO } from '@/api/oa/meetingroom/room'
import type { FormInstance } from 'element-plus'
import { getBookableMeetingRoomPage } from '@/api/oa/meetingroom/room'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import OaMeetingRoomScheduleDialog from './oa-meeting-room-schedule-dialog.vue'

defineOptions({ name: 'OaMeetingRoomSelectDialog' })

const emit = defineEmits<{ select: [room: OaMeetingRoomRespVO] }>() // 选择成功回调

const message = useMessage() // 消息弹窗
const dialogVisible = ref(false) // 弹窗是否展示
const loading = ref(false) // 列表加载中
const list = ref<OaMeetingRoomRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总条数
const selectedId = ref<number>() // 当前选中会议室
const selectedRoom = ref<OaMeetingRoomRespVO>() // 已选会议室，翻页时保留
const scheduleRef = ref<InstanceType<typeof OaMeetingRoomScheduleDialog>>() // 预定信息弹窗引用
const queryParams = reactive({
  name: '',
  location: '',
  type: undefined as number | undefined,
  pageNo: 1,
  pageSize: 10
}) // 搜索条件
const queryFormRef = ref<FormInstance>() // 搜索的表单

/** 打开弹窗 */
function open(roomId?: number) {
  dialogVisible.value = true
  selectedId.value = roomId
  selectedRoom.value = undefined
  list.value = []
  total.value = 0
  handleReset()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBookableMeetingRoomPage(queryParams)
    list.value = data.list
    total.value = data.total
    const room = list.value.find((item) => item.id === selectedId.value)
    if (room) {
      selectedRoom.value = room
    }
  } finally {
    loading.value = false
  }
}

/** 搜索操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 选中会议室 */
function handleSelect(room: OaMeetingRoomRespVO) {
  selectedId.value = room.id
  selectedRoom.value = room
}

/** 确认选择 */
function submitForm() {
  const room = selectedRoom.value
  // 未重新选择时保留原会议室，不要求原记录位于当前页
  if (!room && selectedId.value) {
    dialogVisible.value = false
    return
  }
  if (!room) {
    message.warning('请选择会议室')
    return
  }
  emit('select', room)
  dialogVisible.value = false
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="选择会议室" width="1050px">
    <!-- 会议室搜索 -->
    <ElForm ref="queryFormRef" :model="queryParams" :inline="true" label-width="90px">
      <ElFormItem label="会议室名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入会议室名称"
          clearable
          class="!w-200px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="会议室位置" prop="location">
        <ElInput
          v-model="queryParams.location"
          placeholder="请输入会议室位置"
          clearable
          class="!w-200px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="会议室类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择会议室类型"
          clearable
          class="!w-200px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 单选列表 -->
    <ElTable v-loading="loading" :data="list" highlight-current-row @row-click="handleSelect">
      <ElTableColumn width="55">
        <template #default="{ row }">
          <ElRadio v-model="selectedId" :value="row.id" @change="handleSelect(row)">
            <span></span>
          </ElRadio>
        </template>
      </ElTableColumn>
      <ElTableColumn label="会议室名称" prop="name" min-width="180" />
      <ElTableColumn label="会议室位置" prop="location" min-width="180" />
      <ElTableColumn label="会议室类型" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_MEETING_ROOM_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="坐席数" prop="seatCount" width="85" />
      <ElTableColumn label="可用状态" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_MEETING_ROOM_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="负责人" prop="managerName" width="120" />
      <ElTableColumn label="操作" width="130">
        <template #default="{ row }">
          <ElButton link type="primary" @click.stop="scheduleRef?.open(row.id, row.name)">
            查看预定信息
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
    <template #footer>
      <ElButton type="primary" :disabled="loading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <OaMeetingRoomScheduleDialog ref="scheduleRef" :show-bookings="false" />
</template>
