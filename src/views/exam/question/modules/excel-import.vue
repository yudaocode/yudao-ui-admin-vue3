<!-- Excel 导入试题：先预检，再导入 -->
<script lang="ts" setup>
import type { UploadFile, UploadInstance } from 'element-plus'

import type { ExamQuestionImportRespVO } from '@/api/exam/question'

import {
  exportImportErrorExcel,
  getImportTemplate,
  importQuestionExcel,
  parseQuestionExcel
} from '@/api/exam/question'
import download from '@/utils/download'
import { checkFileType } from '@/utils/file'
import { ExamBankSelect } from '@/views/exam/bank/components'

import ImportResult from './import-result.vue'

defineOptions({ name: 'ExamQuestionExcelImport' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false) // 预检的加载中
const submitLoading = ref(false) // 导入的加载中
const templateLoading = ref(false) // 下载模板的加载中
const exportErrorLoading = ref(false) // 下载错误行的加载中
const bankId = ref<number>()
const skipDuplicate = ref(true)
const file = ref<File>()
const result = ref<ExamQuestionImportRespVO>()
const uploadRef = ref<UploadInstance>()

const submitCount = computed(() => {
  const items = result.value?.items ?? []
  return items.filter(
    (item) =>
      (!item.errors || item.errors.length === 0) && (!skipDuplicate.value || !item.duplicate)
  ).length
})

/** 打开弹窗 */
function open(id?: number) {
  bankId.value = id
  skipDuplicate.value = true
  handleClear()
  dialogVisible.value = true
}

/** 清空已选择的文件 */
function handleClear() {
  file.value = undefined
  result.value = undefined
  uploadRef.value?.clearFiles()
}

/** 组装上传的数据 */
function buildFormData() {
  const data = new FormData()
  data.append('file', file.value!)
  data.append('bankId', String(bankId.value))
  data.append('skipDuplicate', String(skipDuplicate.value))
  return data
}

/** 选择文件后，立即预检 */
async function handleFileChange(uploadFile: UploadFile) {
  handleClear()
  // TODO DONE @AI：“!/\.xlsx?$/i.test(uploadFile.name)”是不是应该抽到全局噢；类似这种小工具方法，agents md 加下，得让 ai 有意识的抽取；；已改用 @/utils/file 的 checkFileType（xls 同时放行 xlsx），并在两份 AGENTS.md 补充「通用小工具优先复用与抽取」约定
  if (!uploadFile.raw || !checkFileType(uploadFile.raw, ['xls'])) {
    message.error('只支持 xls、xlsx 格式的文件')
    return
  }
  file.value = uploadFile.raw
  await handleParse()
}

/** 预检文件 */
async function handleParse() {
  if (!file.value || !bankId.value) {
    return
  }
  loading.value = true
  try {
    result.value = (await parseQuestionExcel(buildFormData())).data
  } catch (error) {
    handleClear()
    throw error
  } finally {
    loading.value = false
  }
}

/** 下载模板 */
async function handleTemplate() {
  templateLoading.value = true
  try {
    const data = await getImportTemplate()
    download.excel(data, '试题导入模板.xls')
  } finally {
    templateLoading.value = false
  }
}

/** 下载有错误的行 */
async function handleExportError() {
  exportErrorLoading.value = true
  try {
    const data = await exportImportErrorExcel(buildFormData())
    download.excel(data, '试题导入错误.xls')
  } finally {
    exportErrorLoading.value = false
  }
}

/** 提交导入；有错误的试题不会导入 */
async function submitForm() {
  if (result.value?.errorCount) {
    try {
      await message.confirm(
        `有 ${result.value.errorCount} 道试题存在错误，只导入通过的 ${submitCount.value} 道，确认继续吗？`
      )
    } catch {
      return
    }
  }
  submitLoading.value = true
  try {
    const { data } = await importQuestionExcel(buildFormData())
    message.success(`成功导入 ${data.importCount} 道试题`)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    submitLoading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="Excel 导入试题" width="900">
    <div v-loading="loading">
      <div class="mb-10px flex flex-wrap items-center gap-10px">
        <span>导入到</span>
        <div class="w-260px">
          <ExamBankSelect
            v-if="dialogVisible"
            v-model="bankId"
            :clearable="false"
            @change="handleParse"
          />
        </div>
        <ElUpload
          ref="uploadRef"
          :auto-upload="false"
          :disabled="!bankId"
          :on-change="handleFileChange"
          :show-file-list="false"
          accept=".xls,.xlsx"
        >
          <ElButton :disabled="!bankId" type="primary">
            <Icon icon="ep:upload" class="mr-5px" />
            选择文件
          </ElButton>
        </ElUpload>
        <ElButton :loading="templateLoading" plain @click="handleTemplate">下载模板</ElButton>
        <span v-if="file" class="text-[var(--el-text-color-secondary)]">{{ file.name }}</span>
      </div>
      <div class="h-460px">
        <ImportResult :result="result" />
      </div>
    </div>
    <template #footer>
      <ElButton
        v-if="result?.errorCount"
        :loading="exportErrorLoading"
        plain
        type="danger"
        @click="handleExportError"
      >
        下载错误行
      </ElButton>
      <ElCheckbox v-model="skipDuplicate" class="!mx-20px" label="跳过疑似重复的试题" />
      <ElButton
        :disabled="loading || submitCount <= 0"
        :loading="submitLoading"
        type="primary"
        @click="submitForm"
      >
        导入 {{ submitCount }} 道
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
