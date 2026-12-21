<script setup lang="ts">
import type { UserRespVO } from '@/api/system/user'
import type { FormInstance, FormRules } from 'element-plus'
import type { OaMeetingRoomRespVO } from '@/api/oa/meetingroom/room'
import { createMeetingRoom, getMeetingRoom, updateMeetingRoom } from '@/api/oa/meetingroom/room'
import { DICT_TYPE, OaMeetingRoomBookingScope, OaMeetingRoomStatus } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'OaMeetingRoomForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaMeetingRoomRespVO>({
  equipments: [],
  bookingUserIds: [],
  fileUrls: []
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  location: [{ required: true, message: '位置不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '类型不能为空', trigger: 'change' }],
  managerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  bookingScope: [{ required: true, message: '预定范围不能为空', trigger: 'change' }],
  bookingUserIds: [
    { required: true, type: 'array', min: 1, message: '请选择可预定成员', trigger: 'change' }
  ],
  sort: [{ required: true, message: '排序不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formLoading.value = true
  try {
    if (id) {
      formData.value.id = id
      formData.value = await getMeetingRoom(id)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 选择负责人，回显联系方式 */
function handleManagerChange(user: UserRespVO | UserRespVO[] | undefined) {
  formData.value.managerPhone = user && !Array.isArray(user) ? user.mobile : undefined
}

/** 提交表单 */
async function submitForm() {
  // 1. 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 2. 保存数据
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createMeetingRoom(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateMeetingRoom(formData.value)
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
    status: OaMeetingRoomStatus.NORMAL,
    allowBooking: true,
    needApproval: false,
    bookingScope: OaMeetingRoomBookingScope.ALL,
    bookingUserIds: [],
    equipments: [],
    sort: 0,
    fileUrls: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1050px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="会议室名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入名称" maxlength="100" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="会议室类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择类型" class="!w-full">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="会议室位置" prop="location">
            <ElInput v-model="formData.location" placeholder="请输入位置" maxlength="255" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="负责人" prop="managerUserId">
            <UserDialogSelect v-model="formData.managerUserId" @change="handleManagerChange" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="负责人联系方式">
            <ElInput v-model="formData.managerPhone" placeholder="选择负责人后显示" disabled />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="可用状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="会议室图片" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="坐席数" prop="seatCount">
            <ElInputNumber v-model="formData.seatCount" :min="1" :precision="0" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="会议室设备" prop="equipments">
            <ElSelect
              v-model="formData.equipments"
              placeholder="请选择设备"
              multiple
              class="!w-full"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_EQUIPMENT)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="允许预定" prop="allowBooking">
            <ElSwitch v-model="formData.allowBooking" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="预定需审批" prop="needApproval">
            <ElSwitch v-model="formData.needApproval" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="可用范围" prop="bookingScope">
            <ElRadioGroup v-model="formData.bookingScope">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_MEETING_ROOM_BOOKING_SCOPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="显示顺序" prop="sort">
            <ElInputNumber v-model="formData.sort" :min="0" :precision="0" class="!w-full" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem
            v-if="formData.bookingScope === OaMeetingRoomBookingScope.SPECIFIED"
            label="指定成员"
            prop="bookingUserIds"
          >
            <UserDialogSelect v-model="formData.bookingUserIds" :multiple="true" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="附件" prop="fileUrls">
            <FileUpload v-model="formData.fileUrls" :max-number="10" :max-size="10" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              :rows="2"
              placeholder="请输入备注"
              maxlength="200"
              show-word-limit
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
