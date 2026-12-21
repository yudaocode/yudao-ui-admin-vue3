<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaVehicleReturnRespVO } from '@/api/oa/vehicle/return'
import type { OaVehicleApplyRespVO } from '@/api/oa/vehicle/apply'

import { createVehicleReturn, getVehicleReturn, updateVehicleReturn } from '@/api/oa/vehicle/return'
import { getVehicleApply } from '@/api/oa/vehicle/apply'
import { formatDateTime } from '@/utils/date'
import { BpmProcessInstanceStatus, OA_VEHICLE_RETURN_STATUS } from '@/utils/constants'

import { OaVehicleApplySelect } from '../../apply/components'

defineOptions({ name: 'OaVehicleReturnForm' })

const emit = defineEmits(['success'])

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaVehicleReturnRespVO>({
  id: undefined,
  no: '',
  applyId: undefined,
  actualStartTime: undefined,
  startLocation: '',
  reason: '',
  passenger: '',
  actualReturnTime: undefined,
  returnLocation: '',
  remark: '',
  fileUrls: []
})
const formRules = reactive<FormRules>({
  applyId: [{ required: true, message: '用车申请不能为空', trigger: 'change' }],
  actualStartTime: [{ required: true, message: '实际出车时间不能为空', trigger: 'change' }],
  startLocation: [{ required: true, message: '实际出车地点不能为空', trigger: 'blur' }],
  reason: [{ required: true, message: '用车事由不能为空', trigger: 'blur' }],
  actualReturnTime: [{ required: true, message: '实际回车时间不能为空', trigger: 'change' }],
  returnLocation: [{ required: true, message: '实际回车地点不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number, applyId?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getVehicleReturn(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else if (applyId) {
    // 从用车申请发起还车时，回填关联申请
    formData.value.applyId = applyId
    handleApplyChange(await getVehicleApply(applyId))
  }
}

/** 切换申请时带入计划值，还车人可按实际行程修改 */
function handleApplyChange(apply?: OaVehicleApplyRespVO) {
  formData.value.actualStartTime = apply?.startTime ? formatDateTime(apply.startTime) : undefined
  formData.value.startLocation = apply?.startLocation || ''
  formData.value.reason = apply?.reason || ''
  formData.value.passenger = apply?.passenger || ''
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createVehicleReturn(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateVehicleReturn(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    fileUrls: [],
    id: undefined,
    no: '',
    applyId: undefined,
    actualStartTime: undefined,
    startLocation: '',
    reason: '',
    passenger: '',
    actualReturnTime: undefined,
    returnLocation: '',
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="900px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <ElFormItem label="申请单号">
        <ElInput v-model="formData.no" placeholder="保存后自动生成" disabled />
      </ElFormItem>
      <ElFormItem label="用车申请" prop="applyId">
        <OaVehicleApplySelect
          v-model="formData.applyId"
          :status="BpmProcessInstanceStatus.APPROVE"
          :return-status="OA_VEHICLE_RETURN_STATUS.PENDING_RETURN"
          class="!w-full"
          @change="handleApplyChange"
        />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="实际出车时间" prop="actualStartTime">
            <ElDatePicker
              v-model="formData.actualStartTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择实际出车时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="实际出车地点" prop="startLocation">
            <ElInput
              v-model="formData.startLocation"
              placeholder="请输入实际出车地点"
              maxlength="255"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="用车事由" prop="reason">
        <ElInput
          v-model="formData.reason"
          type="textarea"
          placeholder="请输入用车事由"
          maxlength="500"
        />
      </ElFormItem>
      <ElFormItem label="随行人" prop="passenger">
        <ElInput v-model="formData.passenger" placeholder="请输入随行人" maxlength="500" />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="实际回车时间" prop="actualReturnTime">
            <ElDatePicker
              v-model="formData.actualReturnTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择实际回车时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="实际回车地点" prop="returnLocation">
            <ElInput
              v-model="formData.returnLocation"
              placeholder="请输入实际回车地点"
              maxlength="255"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="还车说明" prop="remark">
        <ElInput
          v-model="formData.remark"
          type="textarea"
          :rows="2"
          placeholder="请输入还车说明"
          maxlength="500"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
