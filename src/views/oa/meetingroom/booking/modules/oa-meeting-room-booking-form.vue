<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaMeetingRoomBookingRespVO } from '@/api/oa/meetingroom/booking'
import type { OaMeetingRoomRespVO } from '@/api/oa/meetingroom/room'
import { OaMeetingRoomSelectDialog } from '../../room/components'
import {
  createMeetingRoomBooking,
  getMeetingRoomBooking,
  updateMeetingRoomBooking
} from '@/api/oa/meetingroom/booking'
import { DICT_TYPE, OaMeetingRoomReminderType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { UserSelectV2 } from '@/views/system/user/components'

defineOptions({ name: 'OaMeetingRoomBookingForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaMeetingRoomBookingRespVO>({
  attendeeUserIds: [],
  fileUrls: []
})
const formRules = reactive<FormRules>({
  roomId: [{ required: true, message: '会议室不能为空', trigger: 'change' }],
  title: [{ required: true, message: '会议主题不能为空', trigger: 'blur' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  endTime: [
    { required: true, message: '结束时间不能为空', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (
          value &&
          formData.value.startTime &&
          Number(value) <= Number(formData.value.startTime)
        ) {
          callback(new Error('结束时间必须晚于开始时间'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  moderatorUserId: [{ required: true, message: '主持人不能为空', trigger: 'change' }],
  reminderType: [{ required: true, message: '提醒方式不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const roomSelectRef = ref<InstanceType<typeof OaMeetingRoomSelectDialog>>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formLoading.value = true
  try {
    if (id) {
      formData.value.id = id
      formData.value = await getMeetingRoomBooking(id)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 选择会议室，回显名称和位置 */
function handleRoomSelect(room: OaMeetingRoomRespVO) {
  formData.value.roomId = room.id
  formData.value.roomLocation = room.location
  formData.value.roomName = room.name
}

/** 提交表单 */
async function submitForm() {
  // 1. 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  // 2. 保存数据
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createMeetingRoomBooking(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateMeetingRoomBooking(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    attendeeUserIds: [],
    reminderType: OaMeetingRoomReminderType.NONE,
    fileUrls: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1000px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="会议室" prop="roomId">
        <el-input
          v-model="formData.roomName"
          placeholder="请选择会议室"
          readonly
          class="cursor-pointer"
          @click="roomSelectRef?.open(formData.roomId)"
        >
          <template #suffix><Icon icon="ep:search" /></template>
        </el-input>
      </el-form-item>
      <el-form-item label="会议室位置">
        <el-input v-model="formData.roomLocation" disabled placeholder="选择会议室后显示" />
      </el-form-item>
      <el-form-item label="会议主题" prop="title">
        <el-input v-model="formData.title" placeholder="请输入会议主题" maxlength="200" />
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="会议开始时间" prop="startTime">
            <el-date-picker
              v-model="formData.startTime"
              type="datetime"
              value-format="x"
              placeholder="请选择开始时间"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="会议结束时间" prop="endTime">
            <el-date-picker
              v-model="formData.endTime"
              type="datetime"
              value-format="x"
              placeholder="请选择结束时间"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="主持人" prop="moderatorUserId">
            <UserSelectV2 v-model="formData.moderatorUserId" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="会议提醒" prop="reminderType">
            <el-select v-model="formData.reminderType" placeholder="请选择提醒方式" class="!w-full">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_REMINDER_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="参会人员" prop="attendeeUserIds">
        <UserSelectV2 v-model="formData.attendeeUserIds" :multiple="true" />
      </el-form-item>
      <el-form-item label="会议说明" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入会议内容"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="申请备注" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="2"
          placeholder="请输入备注"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <OaMeetingRoomSelectDialog ref="roomSelectRef" @select="handleRoomSelect" />
</template>
