<script lang="ts" setup>
import type { UploadInstance } from 'element-plus'

import { importDeviceTemplate } from '@/api/iot/device/device'
import { getAccessToken, getTenantId } from '@/utils/auth'
import download from '@/utils/download'

defineOptions({ name: 'IoTDeviceImportForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const uploadRef = ref<UploadInstance>()
const importUrl =
  import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL + '/iot/device/import'
const uploadHeaders = ref()
const fileList = ref([])
const updateSupport = ref(0) // 是否更新已经存在的设备数据

/** 打开表单 */
function open() {
  dialogVisible.value = true
  updateSupport.value = 0
  fileList.value = []
  resetForm()
}

/** 提交表单 */
async function submitForm() {
  if (fileList.value.length == 0) {
    message.error('请上传文件')
    return
  }
  // 提交请求
  uploadHeaders.value = {
    Authorization: 'Bearer ' + getAccessToken(),
    'tenant-id': getTenantId()
  }
  formLoading.value = true
  uploadRef.value!.submit()
}

/** 文件上传成功 */
function submitFormSuccess(response: any) {
  if (response.code !== 0) {
    message.error(response.msg)
    formLoading.value = false
    return
  }
  // 拼接提示语
  const data = response.data
  let text = '上传成功数量：' + data.createDeviceNames.length + ';'
  for (let deviceName of data.createDeviceNames) {
    text += '< ' + deviceName + ' >'
  }
  text += '更新成功数量：' + data.updateDeviceNames.length + ';'
  for (const deviceName of data.updateDeviceNames) {
    text += '< ' + deviceName + ' >'
  }
  text += '更新失败数量：' + Object.keys(data.failureDeviceNames).length + ';'
  for (const deviceName in data.failureDeviceNames) {
    text += '< ' + deviceName + ': ' + data.failureDeviceNames[deviceName] + ' >'
  }
  message.alert(text)
  formLoading.value = false
  dialogVisible.value = false
  // 发送操作成功的事件
  emit('success')
}

/** 上传错误提示 */
function submitFormError(): void {
  message.error('上传失败，请您重新上传！')
  resetForm()
}

/** 重置表单 */
async function resetForm(): Promise<void> {
  // 重置上传状态和文件
  formLoading.value = false
  await nextTick()
  uploadRef.value?.clearFiles()
}

/** 文件数超出提示 */
function handleExceed(): void {
  message.error('最多只能上传一个文件！')
}

/** 下载设备导入模板 */
async function importTemplate() {
  const res = await importDeviceTemplate()
  download.excel(res, '设备导入模版.xls')
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="设备导入" width="400">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :action="importUrl + '?updateSupport=' + updateSupport"
      :auto-upload="false"
      :disabled="formLoading"
      :headers="uploadHeaders"
      :limit="1"
      :on-error="submitFormError"
      :on-exceed="handleExceed"
      :on-success="submitFormSuccess"
      accept=".xlsx, .xls"
      drag
    >
      <Icon icon="ep:upload" />
      <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
      <template #tip>
        <div class="el-upload__tip text-center">
          <div class="el-upload__tip">
            <el-checkbox v-model="updateSupport" />
            是否更新已经存在的设备数据
          </div>
          <span>仅允许导入 xls、xlsx 格式文件。</span>
          <el-link
            :underline="false"
            style="font-size: 12px; vertical-align: baseline"
            type="primary"
            @click="importTemplate"
          >
            下载模板
          </el-link>
        </div>
      </template>
    </el-upload>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
