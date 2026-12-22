<!-- OTA 升级任务新增表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotOtaTaskCreateReqVO } from '@/api/iot/ota/task'

import { getSimpleDeviceList } from '@/api/iot/device/device'
import { createOtaTask } from '@/api/iot/ota/task'
import { IoTOtaTaskDeviceScopeEnum } from '@/utils/constants'

defineOptions({ name: 'OtaTaskForm' })

const props = defineProps<{
  firmwareId: number
  productId: number
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<IotOtaTaskCreateReqVO>({
  name: '',
  deviceScope: IoTOtaTaskDeviceScopeEnum.ALL.value,
  firmwareId: props.firmwareId,
  description: '',
  deviceIds: []
})
const formRef = ref<FormInstance>()
const formRules: FormRules<IotOtaTaskCreateReqVO> = {
  name: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  deviceScope: [{ required: true, message: '请选择升级范围', trigger: 'change' }],
  deviceIds: [{ required: true, message: '请至少选择一个设备', trigger: 'change' }]
}
const devices = ref<IotDeviceRespVO[]>([]) // 可选的升级设备

/** 打开表单 */
async function open() {
  dialogVisible.value = true
  resetForm()
  // 加载设备列表
  devices.value = (await getSimpleDeviceList(undefined, props.productId)) || []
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
    await createOtaTask(formData.value)
    message.success('创建成功')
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
    name: '',
    deviceScope: IoTOtaTaskDeviceScopeEnum.ALL.value,
    firmwareId: props.firmwareId,
    description: '',
    deviceIds: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <ElDialog v-model="dialogVisible" title="新增升级任务" width="800px" append-to-body>
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElFormItem label="任务名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入任务名称" />
      </ElFormItem>
      <ElFormItem label="任务描述" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入任务描述"
        />
      </ElFormItem>
      <ElFormItem label="升级范围" prop="deviceScope">
        <ElSelect v-model="formData.deviceScope" placeholder="请选择升级范围" class="w-full">
          <ElOption
            v-for="item in Object.values(IoTOtaTaskDeviceScopeEnum)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem
        label="选择设备"
        prop="deviceIds"
        v-if="formData.deviceScope === IoTOtaTaskDeviceScopeEnum.SELECT.value"
      >
        <ElSelect
          v-model="formData.deviceIds"
          multiple
          placeholder="请选择设备"
          class="w-full"
          filterable
          reserve-keyword
        >
          <ElOption
            v-for="device in devices"
            :key="device.id"
            :label="device.deviceName"
            :value="device.id"
          />
        </ElSelect>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </ElDialog>
</template>
