<script lang="ts" setup>
import type { FormInstance, FormRules, UploadFile, UploadUserFile } from 'element-plus'

import { importModel } from '@/api/bpm/model'

defineOptions({ name: 'BpmModelImportForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const file = ref<File>()
const fileList = ref<UploadUserFile[]>([])
const formRef = ref<FormInstance>()
const formData = reactive({ key: '', name: '' })
const formRules: FormRules = {
  key: [{ required: true, message: '请输入流程标识' }],
  name: [{ required: true, message: '请输入流程名称' }]
}

/** 打开导入弹窗 */
function open() {
  dialogVisible.value = true
  resetForm()
}

/** 选择流程模型文件，并回填流程标识、名称 */
async function handleChange(uploadFile: UploadFile) {
  if (!uploadFile.raw) {
    return
  }
  if (!uploadFile.name.toLowerCase().endsWith('.json')) {
    message.error('仅支持上传 JSON 格式的流程模型文件')
    resetFile()
    return
  }
  try {
    const data = JSON.parse(await uploadFile.raw.text())
    file.value = uploadFile.raw
    formData.key = data.key || ''
    formData.name = data.name || ''
  } catch {
    resetFile()
    message.error('JSON 文件格式不正确')
  }
}

/** 提交导入 */
async function submitForm() {
  if (!file.value) {
    return message.warning('请上传流程模型文件')
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await importModel(file.value, formData.key, formData.name)
    message.success('导入成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 清空已选文件 */
function resetFile() {
  file.value = undefined
  fileList.value = []
}

/** 重置表单 */
function resetForm() {
  resetFile()
  formData.key = ''
  formData.name = ''
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="导入流程模型" width="640">
    <el-alert
      class="mb-15px"
      description="导入会完整保留流程配置，并将新模型归属到当前租户。请确认人员、部门、表单、子流程等关联在当前租户有效后再发布。"
      show-icon
      title="导入说明"
      type="info"
    />
    <el-form ref="formRef" :model="formData" label-width="100px">
      <el-form-item label="流程模型文件">
        <el-upload
          v-model:file-list="fileList"
          :auto-upload="false"
          :limit="1"
          accept=".json"
          drag
          :on-change="handleChange"
          :on-remove="resetFile"
        >
          <Icon class="mb-10px" icon="ep:upload-filled" :size="32" />
          <div>点击或拖拽 JSON 流程模型文件到此处</div>
        </el-upload>
      </el-form-item>
      <el-form-item label="流程标识" prop="key" :rules="formRules.key">
        <el-input v-model="formData.key" placeholder="请输入流程标识" />
      </el-form-item>
      <el-form-item label="流程名称" prop="name" :rules="formRules.name">
        <el-input v-model="formData.name" placeholder="请输入流程名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
