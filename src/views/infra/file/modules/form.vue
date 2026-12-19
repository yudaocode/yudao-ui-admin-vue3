<!-- 文件上传表单 -->
<script lang="ts" setup>
import type { UploadFile, UploadInstance, UploadProgressEvent } from 'element-plus'

import { useUpload } from '@/components/upload/use-upload'

defineOptions({ name: 'InfraFileForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const fileList = ref([])
const data = ref({ path: '' }) // 上传附带参数，path 取选中文件名
const uploadRef = ref<UploadInstance>()

const { uploadUrl, customRequest } = useUpload()

/** 打开表单 */
function open() {
  dialogVisible.value = true
  resetForm()
}

/** 选中文件后，记录上传路径 */
function handleFileChange(file: UploadFile) {
  data.value.path = file.name
}

/** 更新上传进度 */
function handleProgress(upEvt: UploadProgressEvent, file: UploadFile) {
  file.percentage = upEvt.percent
}

/** 提交表单 */
function submitFileForm() {
  if (fileList.value.length === 0) {
    message.error('请上传文件')
    return
  }
  formLoading.value = true
  uploadRef.value?.submit()
}

/** 上传成功 */
function submitFormSuccess() {
  dialogVisible.value = false
  formLoading.value = false
  uploadRef.value?.clearFiles()
  message.success(t('common.createSuccess'))
  // 发送操作成功的事件
  emit('success')
}

/** 上传失败 */
function submitFormError() {
  message.error('上传失败，请您重新上传！')
  formLoading.value = false
}

/** 文件数超出限制 */
function handleExceed() {
  message.error('最多只能上传一个文件！')
}

/** 重置表单 */
function resetForm() {
  formLoading.value = false
  uploadRef.value?.clearFiles()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上传文件">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :action="uploadUrl"
      :auto-upload="false"
      :data="data"
      :disabled="formLoading"
      :limit="1"
      :on-change="handleFileChange"
      :on-error="submitFormError"
      :on-exceed="handleExceed"
      :on-progress="handleProgress"
      :on-success="submitFormSuccess"
      :http-request="customRequest"
      accept=".jpg, .png, .gif"
      drag
    >
      <i class="el-icon-upload"></i>
      <div class="el-upload__text"> 将文件拖到此处，或 <em>点击上传</em></div>
      <template #tip>
        <div class="el-upload__tip" style="color: red">
          提示：仅允许导入 jpg、png、gif 格式文件！
        </div>
      </template>
    </el-upload>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitFileForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
