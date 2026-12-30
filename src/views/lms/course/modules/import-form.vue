<!-- 课程包导入弹窗 -->
<script lang="ts" setup>
import type { UploadFile, UploadInstance, UploadUserFile } from 'element-plus'

import { genFileId } from 'element-plus'

import { importCoursePackage } from '@/api/lms/course'

defineOptions({ name: 'LmsCourseImportForm' })
const emit = defineEmits<{ success: [courseId: number] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const file = ref<File>() // 待导入的课程包
const fileList = ref<UploadUserFile[]>([])
const uploadRef = ref<UploadInstance>()

/** 打开导入弹窗 */
function open() {
  dialogVisible.value = true
  resetFile()
}

/** 选择课程包，仅支持 .zip 文件 */
function handleChange(uploadFile: UploadFile) {
  if (!uploadFile.raw) {
    return
  }
  if (!uploadFile.name.toLowerCase().endsWith('.zip')) {
    message.error('仅支持上传 .zip 格式的课程包')
    resetFile()
    return
  }
  file.value = uploadFile.raw
}

/** 已选文件时再次选择，覆盖为新文件 */
function handleExceed(files: File[]) {
  uploadRef.value?.clearFiles()
  uploadRef.value?.handleStart(Object.assign(files[0], { uid: genFileId() }))
}

/** 提交导入 */
async function submitForm() {
  if (!file.value) {
    message.warning('请选择课程包文件')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const courseId = await importCoursePackage(file.value)
    message.success('导入成功，已生成草稿课程')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success', courseId)
  } finally {
    formLoading.value = false
  }
}

/** 清空已选文件 */
function resetFile() {
  file.value = undefined
  fileList.value = []
}

/** 供父组件打开课程包导入弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="导入课程包" width="560">
    <div v-loading="formLoading" data-testid="lms-course-import-form">
      <ElAlert
        :closable="false"
        class="mb-15px"
        show-icon
        title="支持导入本系统导出的标准课程包（.zip），导入后生成草稿课程，不覆盖已有课程"
        type="info"
      />
      <ElUpload
        ref="uploadRef"
        v-model:file-list="fileList"
        :auto-upload="false"
        :limit="1"
        :on-change="handleChange"
        :on-exceed="handleExceed"
        :on-remove="resetFile"
        accept=".zip"
        drag
      >
        <Icon :size="32" class="mb-10px" icon="ep:upload-filled" />
        <div>点击或拖拽课程包 .zip 文件到此处，重新选择将覆盖当前文件</div>
      </ElUpload>
    </div>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
