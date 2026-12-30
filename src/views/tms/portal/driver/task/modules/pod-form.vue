<!-- 司机端上传回单弹窗：大宗货物同时提交磅单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  DriverPortalCargoRespVO,
  DriverPortalPodSubmitReqVO
} from '@/api/tms/portal/driver/task'

import { submitDriverPod } from '@/api/tms/portal/driver/task'
import { cloneDeep } from '@/utils'

defineOptions({ name: 'TmsDriverPortalPodForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<DriverPortalPodSubmitReqVO> = { fileUrls: [], poundFileUrls: [] }
const formData = ref<Partial<DriverPortalPodSubmitReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  fileUrls: [{ required: true, message: '回单照片不能为空', trigger: 'change' }],
  poundFileUrls: [{ required: true, message: '磅单照片不能为空', trigger: 'change' }],
  loadWeight: [
    { required: true, message: '装货净重不能为空', trigger: 'blur' },
    { type: 'number', min: 0.001, message: '装货净重必须大于 0', trigger: 'blur' }
  ],
  receiveWeight: [{ required: true, message: '实收净重不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const cargo = ref<DriverPortalCargoRespVO>() // 回单对应的货物，大宗时需要磅单

/** 打开表单 */
function open(tripId: number, stopId: number, currentCargo: DriverPortalCargoRespVO) {
  resetForm()
  dialogVisible.value = true
  cargo.value = currentCargo
  formData.value.tripId = tripId
  formData.value.stopId = stopId
  formData.value.orderId = currentCargo.orderId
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
    await submitDriverPod(formData.value as DriverPortalPodSubmitReqVO)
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
  cargo.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上传回单" width="760px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="订单号">{{ cargo?.orderNo }}</ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="货物名称">{{ cargo?.goodsName }}</ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="回单照片" prop="fileUrls">
            <ImageUpload v-model="formData.fileUrls" :max-number="9" directory="tms" multiple />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="签收人" prop="signerName">
            <ElInput
              v-model="formData.signerName"
              clearable
              maxlength="64"
              placeholder="请输入签收人"
            />
          </ElFormItem>
        </ElCol>
        <template v-if="cargo?.bulk">
          <ElCol :span="24">
            <ElFormItem label="磅单照片" prop="poundFileUrls">
              <ImageUpload
                v-model="formData.poundFileUrls"
                :max-number="9"
                directory="tms"
                multiple
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="装货净重(吨)" prop="loadWeight">
              <ElInputNumber
                v-model="formData.loadWeight"
                :controls="false"
                :min="0"
                :precision="3"
                class="!w-full"
                placeholder="请输入装货净重"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="实收净重(吨)" prop="receiveWeight">
              <ElInputNumber
                v-model="formData.receiveWeight"
                :controls="false"
                :min="0"
                :precision="3"
                class="!w-full"
                placeholder="请输入实收净重"
              />
            </ElFormItem>
          </ElCol>
        </template>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
