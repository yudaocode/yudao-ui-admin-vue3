<!-- 地区 IP 查询表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import { getAreaByIp } from '@/api/system/area'

defineOptions({ name: 'SystemAreaForm' })

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  ip: '',
  result: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  ip: [{ required: true, message: 'IP 地址不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  resetForm()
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
    formData.value.result = await getAreaByIp(formData.value.ip.trim())
    message.success('查询成功')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    ip: '',
    result: undefined
  }
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="IP 查询">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="IP" prop="ip">
        <ElInput v-model="formData.ip" placeholder="请输入 IP 地址" />
      </ElFormItem>
      <ElFormItem label="地址" prop="result">
        <ElInput v-model="formData.result" placeholder="展示查询 IP 结果" readonly />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
