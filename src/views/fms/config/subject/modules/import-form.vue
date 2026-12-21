<script lang="ts" setup>
import type { UploadInstance, UploadUserFile } from 'element-plus'

import type { FmsSubjectImportRespVO } from '@/api/fms/config/subject'

import { getSubjectImportTemplate, importSubject } from '@/api/fms/config/subject'
import download from '@/utils/download'

defineOptions({ name: 'FmsSubjectImportForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const templateLoading = ref(false) // 导入模板的下载中
const accountSetId = ref(0)
const uploadRef = ref<UploadInstance>()
const fileList = ref<UploadUserFile[]>([])
const importResult = ref<FmsSubjectImportRespVO>()

const failureRows = computed(() =>
  Object.entries(importResult.value?.failureReasons || {}).map(([label, reason]) => ({
    label,
    reason
  }))
)
const failureCount = computed(() => failureRows.value.length)

/** 打开弹窗 */
function open(id: number) {
  dialogVisible.value = true
  accountSetId.value = id
  resetForm()
}

/** 提交导入 */
async function submitForm() {
  if (fileList.value.length === 0 || !fileList.value[0].raw) {
    message.error('请上传文件')
    return
  }
  const file = fileList.value[0].raw
  if (file.size > 2 * 1024 * 1024) {
    message.error('导入文件不能超过 2 MB')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    importResult.value = await importSubject(accountSetId.value, file)
    if (importResult.value.successSubjectCodes.length > 0) {
      // 发送导入成功的事件
      emit('success')
    }
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formLoading.value = false
  fileList.value = []
  importResult.value = undefined
  nextTick(() => uploadRef.value?.clearFiles())
}

/** 文件数超出提示 */
function handleExceed() {
  message.error('最多只能上传一个文件！')
}

/** 下载模板操作 */
async function importTemplate() {
  templateLoading.value = true
  try {
    const data = await getSubjectImportTemplate()
    download.excel(data, '科目导入模板.xlsx')
  } finally {
    templateLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="科目导入" width="600px">
    <ElUpload
      v-if="!importResult"
      ref="uploadRef"
      v-model:file-list="fileList"
      :auto-upload="false"
      :disabled="formLoading"
      :limit="1"
      :on-exceed="handleExceed"
      accept=".xlsx, .xls"
      action="none"
      drag
    >
      <Icon icon="ep:upload" />
      <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
      <template #tip>
        <div class="el-upload__tip text-center">
          <div>一级科目的上级科目编码填写 0，多项辅助核算使用“/”分隔</div>
          <span>仅允许导入 xls、xlsx 格式文件，且不超过 2 MB。</span>
          <ElLink
            :disabled="templateLoading"
            :underline="false"
            class="ml-5px !align-baseline !text-12px"
            type="primary"
            @click="importTemplate"
          >
            下载模板
          </ElLink>
        </div>
      </template>
    </ElUpload>

    <!-- 导入结果 -->
    <template v-else>
      <ElResult
        :icon="failureCount ? 'warning' : 'success'"
        :sub-title="`共 ${importResult.totalCount} 个科目，成功 ${importResult.successSubjectCodes.length} 个，失败 ${failureCount} 个`"
        :title="failureCount ? '科目导入完成，部分数据未导入' : '科目导入成功'"
      />
      <ElTable v-if="failureCount" :data="failureRows" border max-height="260px">
        <ElTableColumn label="导入行" min-width="220" prop="label" show-overflow-tooltip />
        <ElTableColumn label="失败原因" min-width="260" prop="reason" show-overflow-tooltip />
      </ElTable>
    </template>

    <template #footer>
      <template v-if="!importResult">
        <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
      <template v-else>
        <ElButton @click="resetForm">继续导入</ElButton>
        <ElButton type="primary" @click="dialogVisible = false">完 成</ElButton>
      </template>
    </template>
  </Dialog>
</template>
