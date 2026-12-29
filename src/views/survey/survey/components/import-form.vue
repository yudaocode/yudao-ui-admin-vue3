<!-- 导入问卷弹窗：从 JSON 文件创建 -->
<script lang="ts" setup>
// TODO @AI：为什么这个是公用组件噢？
import type { FormInstance, UploadFile, UploadInstance, UploadRawFile } from 'element-plus'

import { importSurveyJson } from '@/api/survey/survey'
import { checkFileSize, checkFileType } from '@/utils/file'

import BaseFields from './base-fields.vue'

defineOptions({ name: 'SurveyImportForm' })

const MAX_SIZE = 5 // 文件大小上限，单位 MB

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)

const defaultData: { file?: File; groupId?: number } = {
  file: undefined,
  groupId: undefined
}
const formData = ref({ ...defaultData })
const formRef = ref<FormInstance>()
const uploadRef = ref<UploadInstance>()

/** 打开弹窗 */
function open(groupId?: number) {
  resetForm()
  formData.value.groupId = groupId
  dialogVisible.value = true
}

/** 提交导入 */
async function submitForm() {
  const { file, groupId } = formData.value
  if (!file) {
    message.warning('请选择 JSON 文件')
    return
  }
  let id: number
  formLoading.value = true
  try {
    // 提交请求
    id = await importSurveyJson(file, groupId)
    message.success('导入成功')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
  // 进入设计页
  await push({ name: 'SurveyDetail', query: { id, tab: 'design' } })
}

/** 选择文件：类型或大小不符合时直接移除 */
function handleChange(uploadFile: UploadFile) {
  const raw = uploadFile.raw
  if (!raw) {
    return
  }
  if (!checkFileType(raw, ['json'])) {
    message.error('仅支持 JSON 文件')
    uploadRef.value?.handleRemove(uploadFile)
    return
  }
  if (!checkFileSize(raw, MAX_SIZE)) {
    message.error(`文件大小不能超过 ${MAX_SIZE}MB`)
    uploadRef.value?.handleRemove(uploadFile)
    return
  }
  formData.value.file = raw
}

/** 移除文件 */
function handleRemove() {
  formData.value.file = undefined
}

/** 文件数超出时替换为最新选择的文件 */
function handleExceed(files: File[]) {
  uploadRef.value?.clearFiles()
  uploadRef.value?.handleStart(files[0] as UploadRawFile)
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
  uploadRef.value?.clearFiles()
}

/** 供父组件打开导入问卷弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="导入问卷" width="500" destroy-on-close>
    <ElForm ref="formRef" v-loading="formLoading" :model="formData" label-width="100px">
      <ElFormItem label="导入文件" prop="file" required>
        <template #label>
          <Tooltip
            title="导入文件"
            :message="`选择从问卷系统导出的 JSON，不超过 ${MAX_SIZE}MB。密码、密钥和答卷不在导出文件中`"
          />
        </template>
        <ElUpload
          ref="uploadRef"
          class="w-full"
          accept=".json"
          action="#"
          drag
          :auto-upload="false"
          :disabled="formLoading"
          :limit="1"
          :on-change="handleChange"
          :on-exceed="handleExceed"
          :on-remove="handleRemove"
        >
          <Icon icon="ep:upload" />
          <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        </ElUpload>
      </ElFormItem>
      <BaseFields v-model="formData" :fields="['groupId']" />
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
