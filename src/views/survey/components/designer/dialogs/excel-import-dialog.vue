<!-- Excel 导入：下载模板、上传解析、错误行提示，预览后追加 -->
<script lang="ts" setup>
import type { UploadFile, UploadInstance } from 'element-plus'

import type { SurveyImportExcelQuestionsRespVO } from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'

import { getSurveyImportTemplate, importSurveyExcelQuestions } from '@/api/survey/survey'
import download from '@/utils/download'
import { checkFileSize, checkFileType } from '@/utils/file'

import { useDesigner } from '../composables/use-designer'
import QuestionPreview from './question-preview.vue'

defineOptions({ name: 'SurveyDesignerExcelImportDialog' })

const props = defineProps<{
  surveyId: number // 问卷编号
}>()

const MAX_FILE_SIZE = 5 // 文件大小上限，单位 MB

const message = useMessage()
const { insertQuestions } = useDesigner()

const dialogVisible = ref(false)
const loading = ref(false)
const templateLoading = ref(false)
const fileName = ref('')
const questions = shallowRef<SurveyQuestion[]>([])
const errors = ref<SurveyImportExcelQuestionsRespVO['errors']>([])
const uploadRef = ref<UploadInstance>()
let controller: AbortController | undefined // 进行中的解析请求

/** 打开弹窗 */
function open() {
  handleReset()
  dialogVisible.value = true
}

/** 清空解析结果 */
function handleReset() {
  fileName.value = ''
  questions.value = []
  errors.value = []
}

/** 下载模板 */
async function handleTemplate() {
  templateLoading.value = true
  try {
    download.excel(await getSurveyImportTemplate(), '问卷题目导入模板.xlsx')
  } finally {
    templateLoading.value = false
  }
}

/** 选择文件后解析，不写入草稿 */
async function handleFile(file: UploadFile) {
  // 不保留文件列表，允许再次选择同一个文件
  uploadRef.value?.clearFiles()
  if (!file.raw || loading.value) {
    return
  }
  if (!checkFileType(file.raw, ['xlsx'])) {
    message.warning('请选择 .xlsx 文件')
    return
  }
  if (!checkFileSize(file.raw, MAX_FILE_SIZE)) {
    message.warning(`文件不能超过 ${MAX_FILE_SIZE} MB`)
    return
  }
  handleReset()
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller
  loading.value = true
  try {
    const data = await importSurveyExcelQuestions(props.surveyId, file.raw, signal)
    if (signal.aborted) {
      return
    }
    fileName.value = file.name
    questions.value = data?.questions ?? []
    errors.value = data?.errors ?? []
  } catch {
    // 解析失败或主动取消时，保持未选择文件的状态
  } finally {
    if (!signal.aborted) {
      loading.value = false
    }
  }
}

/** 取消进行中的解析，忽略其结果 */
function handleCancel() {
  controller?.abort()
  loading.value = false
}

/** 追加到问卷末尾 */
function handleConfirm() {
  if (insertQuestions(questions.value)) {
    message.success(`已添加 ${questions.value.length} 项，可以按撤销恢复`)
    dialogVisible.value = false
  }
}

/** 卸载 */
onBeforeUnmount(handleCancel)

/** 供父组件打开 Excel 导入弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="Excel 导入" width="720" @close="handleCancel">
    <div v-loading="loading" element-loading-text="解析中，请稍候">
      <div class="mb-12px flex items-center gap-8px">
        <ElButton :loading="templateLoading" @click="handleTemplate">下载模板</ElButton>
        <ElUpload
          ref="uploadRef"
          :auto-upload="false"
          :show-file-list="false"
          accept=".xlsx"
          :disabled="loading"
          :on-change="handleFile"
        >
          <ElButton type="primary" :disabled="loading">
            {{ fileName ? '重新选择文件' : '选择文件' }}
          </ElButton>
        </ElUpload>
        <span class="min-w-0 truncate text-[var(--el-text-color-secondary)]">
          {{ fileName || '按模板填写后上传 .xlsx 文件，解析结果确认后才会加入问卷' }}
        </span>
      </div>
      <template v-if="fileName">
        <template v-if="errors.length > 0">
          <ElAlert
            :title="`${errors.length} 行有错误，这些行不会导入`"
            type="error"
            :closable="false"
          />
          <ElTable :data="errors" max-height="160" size="small" class="mb-12px">
            <ElTableColumn label="行号" prop="row" width="80" />
            <ElTableColumn label="原因" prop="message" />
          </ElTable>
        </template>
        <div class="mb-6px font-600">预览（{{ questions.length }}）</div>
        <ElScrollbar max-height="340px">
          <QuestionPreview v-model="questions" />
        </ElScrollbar>
      </template>
    </div>
    <template #footer>
      <ElButton type="primary" :disabled="questions.length === 0 || loading" @click="handleConfirm">
        追加到问卷末尾
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
