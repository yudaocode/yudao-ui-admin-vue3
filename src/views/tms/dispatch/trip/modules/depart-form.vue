<!-- 派车单发车弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTripDepartReqVO, TmsTripRespVO } from '@/api/tms/dispatch/trip'

import { departTrip } from '@/api/tms/dispatch/trip'

defineOptions({ name: 'TmsTripDepartForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const trip = ref<TmsTripRespVO>()
const defaultData: Partial<TmsTripDepartReqVO> = { departTime: undefined, remark: undefined }
const formData = ref<Partial<TmsTripDepartReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  remark: [{ required: true, message: '代司机操作需要填写备注', trigger: 'blur' }]
})

/** 打开表单 */
function open(row: TmsTripRespVO) {
  resetForm()
  dialogVisible.value = true
  trip.value = row
  formData.value.id = row.id
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await departTrip(formData.value as TmsTripDepartReqVO)
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  trip.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="发车登记" width="520px">
    <ElAlert
      v-if="trip"
      :closable="false"
      :title="`正在代司机 ${trip.driverName} 登记 ${trip.vehicleNo} 发车；发车时按当天再次校验证照和在途冲突`"
      class="!mb-16px"
      show-icon
      type="warning"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="发车时间" prop="departTime">
            <ElDatePicker
              v-model="formData.departTime"
              class="!w-1/1"
              placeholder="请选择发车时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              :rows="2"
              maxlength="500"
              placeholder="请输入备注"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
