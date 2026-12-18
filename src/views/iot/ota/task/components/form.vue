<!-- OTA 升级任务新增表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotOtaTaskCreateReqVO } from '@/api/iot/ota/task'

import { getDeviceListByProductId } from '@/api/iot/device/device'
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
  devices.value = (await getDeviceListByProductId(props.productId)) || []
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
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
  <el-dialog v-model="dialogVisible" title="新增升级任务" width="800px" append-to-body>
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="任务名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入任务名称" />
      </el-form-item>
      <el-form-item label="任务描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入任务描述"
        />
      </el-form-item>
      <el-form-item label="升级范围" prop="deviceScope">
        <el-select v-model="formData.deviceScope" placeholder="请选择升级范围" class="w-full">
          <el-option
            v-for="item in Object.values(IoTOtaTaskDeviceScopeEnum)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="选择设备"
        prop="deviceIds"
        v-if="formData.deviceScope === IoTOtaTaskDeviceScopeEnum.SELECT.value"
      >
        <el-select
          v-model="formData.deviceIds"
          multiple
          placeholder="请选择设备"
          class="w-full"
          filterable
          reserve-keyword
        >
          <el-option
            v-for="device in devices"
            :key="device.id"
            :label="device.deviceName"
            :value="device.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </el-dialog>
</template>
