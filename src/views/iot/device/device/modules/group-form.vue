<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import { updateDeviceGroup } from '@/api/iot/device/device'
import { DeviceGroupSelect } from '@/views/iot/device/group/components'

defineOptions({ name: 'IoTDeviceGroupForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  ids: [] as number[],
  groupIds: [] as number[]
})
const formRules = reactive({
  groupIds: [{ required: true, message: '设备分组不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(ids: number[]) {
  dialogVisible.value = true
  resetForm()
  formData.value.ids = ids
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
    await updateDeviceGroup(formData.value)
    message.success(t('common.updateSuccess'))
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
    ids: [],
    groupIds: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="'添加设备到分组'" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElFormItem label="设备分组" prop="groupIds">
        <DeviceGroupSelect v-model="formData.groupIds" multiple clearable />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
