<!-- 通用 Excel 导入弹窗：业务传入导入、模板下载函数和结果文案，组件负责选择文件、提交与结果提示 -->
<script setup lang="ts">
import type { UploadFile, UploadInstance, UploadRawFile } from 'element-plus'

import type { ExcelImportApi, ExcelImportTemplateApi } from './types'

import { ElMessageBox } from 'element-plus'

import download from '@/utils/download'

defineOptions({ name: 'ExcelImportForm' })

const props = withDefaults(
  defineProps<{
    title?: string // 弹窗标题
    importApi: ExcelImportApi // 导入请求，业务传入已有的 API 方法
    templateApi?: ExcelImportTemplateApi // 模板下载请求，不传时不显示「下载模板」
    templateFileName?: string // 模板下载的文件名
    updateSupportText?: string // 「更新已存在数据」勾选项的文案，不传时不显示勾选项
    maxSize?: number // 文件大小上限，单位 MB，不传时不限制
    formatResult?: (result: any) => string // 导入结果的提示文案，不传或返回空串时不提示
  }>(),
  {
    title: '导入',
    templateFileName: '导入模板.xls'
  }
)
const emit = defineEmits<{ success: [result: any] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const uploadRef = ref<UploadInstance>()
const selectedFile = ref<File>() // 已选择且通过校验的文件；文件列表由 el-upload 自行维护
const updateSupport = ref(false) // 是否更新已经存在的数据

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  formLoading.value = false
  updateSupport.value = false
  selectedFile.value = undefined
  uploadRef.value?.clearFiles()
}

/** 提交导入 */
async function submitForm() {
  const file = selectedFile.value
  if (!file) {
    message.error('请上传文件')
    return
  }
  // 导入中不重复提交
  if (formLoading.value) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求：失败时保留已选文件，便于重试
    const result = await props.importApi(file, updateSupport.value)
    const text = props.formatResult?.(result)
    if (text) {
      showResult(text)
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success', result)
  } finally {
    formLoading.value = false
  }
}

/** 提示导入结果：按纯文本渲染，保留文案中的换行，长串在窄宽下也能折行 */
function showResult(text: string) {
  const content = h('div', { style: 'white-space: pre-wrap; overflow-wrap: anywhere' }, text)
  ElMessageBox.alert(content, t('common.confirmTitle'))
}

/** 选择文件：只接受 xls、xlsx，超出大小上限的文件直接移除 */
function handleChange(uploadFile: UploadFile) {
  const raw = uploadFile.raw
  if (!raw) {
    return
  }
  if (!/\.xlsx?$/i.test(raw.name)) {
    message.error('仅允许导入 xls、xlsx 格式文件')
    uploadRef.value?.handleRemove(uploadFile)
    return
  }
  if (props.maxSize && raw.size / 1024 / 1024 > props.maxSize) {
    message.error(`文件大小不能超过 ${props.maxSize}MB`)
    uploadRef.value?.handleRemove(uploadFile)
    return
  }
  selectedFile.value = raw
}

/** 移除文件 */
function handleRemove() {
  selectedFile.value = undefined
}

/** 文件数超出时替换为最新选择的文件 */
function handleExceed(files: File[]) {
  uploadRef.value?.clearFiles()
  const file = files[0] as UploadRawFile | undefined
  if (file) {
    uploadRef.value?.handleStart(file)
  }
}

/** 下载导入模板 */
async function handleDownloadTemplate() {
  if (!props.templateApi) {
    return
  }
  const data = await props.templateApi()
  download.excel(data, props.templateFileName)
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="400">
    <slot></slot>
    <el-upload
      ref="uploadRef"
      :auto-upload="false"
      :disabled="formLoading"
      :limit="1"
      :on-change="handleChange"
      :on-exceed="handleExceed"
      :on-remove="handleRemove"
      accept=".xlsx, .xls"
      action="#"
      drag
    >
      <Icon icon="ep:upload" />
      <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
      <template #tip>
        <div class="el-upload__tip text-center">
          <div v-if="updateSupportText" class="el-upload__tip">
            <el-checkbox v-model="updateSupport" />
            {{ updateSupportText }}
          </div>
          <span>仅允许导入 xls、xlsx 格式文件{{ maxSize ? `，不超过 ${maxSize}MB` : '' }}。</span>
          <el-link
            v-if="templateApi"
            :underline="false"
            style="font-size: 12px; vertical-align: baseline"
            type="primary"
            @click="handleDownloadTemplate"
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
