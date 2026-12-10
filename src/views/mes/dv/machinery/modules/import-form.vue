<!-- 设备台账导入表单 -->
<script lang="ts" setup>
import type { UploadInstance } from 'element-plus'

import { importMachineryTemplate } from '@/api/mes/dv/machinery'
import { getAccessToken, getTenantId } from '@/utils/auth'
import download from '@/utils/download'

defineOptions({ name: 'MachineryImportForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const uploadRef = ref<UploadInstance>()
const importUrl =
  import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL + '/mes/dv/machinery/import'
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
    resetForm()
    return
  }
  // 拼接提示语
  const data = response.data
  let text = '上传成功数量：' + data.createCodes.length + ';'
  for (let code of data.createCodes) {
    text += '< ' + code + ' >'
  }
  text += '更新成功数量：' + data.updateCodes.length + ';'
  for (const code of data.updateCodes) {
    text += '< ' + code + ' >'
  }
  text += '更新失败数量：' + Object.keys(data.failureCodes).length + ';'
  for (const code in data.failureCodes) {
    text += '< ' + code + ': ' + data.failureCodes[code] + ' >'
  }
  message.alert(text)
  formLoading.value = false
  dialogVisible.value = false
  // 发送操作成功的事件
  emit('success')
}

/** 上传错误提示 */
function submitFormError() {
  message.error('上传失败，请您重新上传！')
  formLoading.value = false
}

/** 重置表单 */
async function resetForm() {
  // 重置上传状态和文件
  formLoading.value = false
  await nextTick()
  uploadRef.value?.clearFiles()
}

/** 文件数超出提示 */
function handleExceed() {
  message.error('最多只能上传一个文件！')
}

/** 下载导入模板 */
async function importTemplate() {
  const res = await importMachineryTemplate()
  download.excel(res, '设备导入模板.xls')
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
