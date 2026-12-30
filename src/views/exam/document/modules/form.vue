<!-- 参考资料新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamBankDocumentSaveReqVO } from '@/api/exam/document'

import {
  createDocument,
  extractDocumentText,
  getDocument,
  updateDocument
} from '@/api/exam/document'
import { FileUpload } from '@/components/upload'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { checkFileType, getFileNameFromUrl } from '@/utils/file'
import { ExamBankSelect } from '@/views/exam/bank/components'

defineOptions({ name: 'ExamDocumentForm' })
const emit = defineEmits<{ success: [] }>()

const CONTENT_MAX_LENGTH = 100000 // 正文的最大长度
const FILE_TYPES = ['pdf', 'doc', 'docx', 'txt', 'md'] // 支持上传的附件格式
const EXTRACT_FILE_TYPES = ['pdf', 'docx', 'txt', 'md'] // 支持提取正文的附件格式

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}资料`)
const formLoading = ref(false)
const defaultData: Partial<ExamBankDocumentSaveReqVO> = {
  bankId: undefined,
  title: '',
  fileUrl: undefined,
  fileName: undefined,
  content: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  remark: ''
}
const formData = ref<Partial<ExamBankDocumentSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ExamBankDocumentSaveReqVO>>({
  bankId: [{ required: true, message: '所属题库不能为空', trigger: 'change' }],
  title: [
    { required: true, message: '资料标题不能为空', trigger: 'blur' },
    { max: 200, message: '资料标题长度不能超过 200 个字符', trigger: 'blur' }
  ],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  remark: [{ max: 500, message: '备注长度不能超过 500 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const fileUploadRef = ref<InstanceType<typeof FileUpload>>()
const uploadedFile = shallowRef<File>() // 本次上传的附件，用于提取正文；编辑时未重新上传则为空
const extractLoading = ref(false) // 提取正文的加载中

/** 打开表单；新增时带入左侧选中的题库 */
async function open(id?: number, bankId?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    formData.value.bankId = bankId
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getDocument(id)
    if (!data) {
      message.warning('参考资料不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 附件上传成功，记录原文件名 */
function handleUploadSuccess(file: File) {
  uploadedFile.value = file
  formData.value.fileName = file.name
}

/** 附件地址变化；删除附件时，同时清空原文件名 */
function handleFileUrlChange(value: string | string[]) {
  formData.value.fileUrl = value as string
  if (!value) {
    uploadedFile.value = undefined
    formData.value.fileName = undefined
  }
}

/** 读取附件：优先使用本次上传的文件，编辑时按附件地址下载 */
async function getAttachment(fileUrl: string, fileName: string) {
  if (uploadedFile.value) {
    return uploadedFile.value
  }
  try {
    const response = await fetch(fileUrl)
    return response.ok ? new File([await response.blob()], fileName) : undefined
  } catch {
    return undefined // 附件已删除，或附件服务器不允许跨域读取
  }
}

/** 提取附件的正文，填入正文框 */
async function handleExtract() {
  const current = formData.value
  const fileUrl = current.fileUrl
  if (!fileUrl) {
    return
  }
  const fileName = current.fileName || getFileNameFromUrl(fileUrl)
  if (!checkFileType(new File([], fileName), EXTRACT_FILE_TYPES)) {
    message.warning(`只支持提取 ${EXTRACT_FILE_TYPES.join('、')} 格式的附件，请手动填写正文`)
    return
  }
  if (current.content) {
    try {
      // 二次确认
      await message.confirm('提取后会覆盖已填写的正文，是否继续？')
    } catch {
      return
    }
  }
  extractLoading.value = true
  try {
    const file = await getAttachment(fileUrl, fileName)
    if (!file) {
      message.warning('无法读取已上传的附件，请重新上传后再提取')
      return
    }
    const text = await extractDocumentText(file)
    // 等待期间可能已切换表单或更换附件
    if (current !== formData.value || current.fileUrl !== fileUrl) {
      return
    }
    current.content = text
    if (text.length >= CONTENT_MAX_LENGTH) {
      message.warning(`附件内容较长，只提取了前 ${CONTENT_MAX_LENGTH} 个字符`)
    } else {
      message.success(`已提取 ${text.length} 个字符`)
    }
  } finally {
    extractLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  if (fileUploadRef.value?.uploading) {
    message.warning('附件正在上传，请稍候')
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ExamBankDocumentSaveReqVO
    if (data.id) {
      await updateDocument(data)
    } else {
      await createDocument(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  uploadedFile.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="800">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElFormItem label="所属题库" prop="bankId">
        <ExamBankSelect v-if="dialogVisible" v-model="formData.bankId" class="!w-full" />
      </ElFormItem>
      <ElFormItem label="资料标题" prop="title">
        <ElInput v-model="formData.title" placeholder="请输入资料标题" />
      </ElFormItem>
      <ElFormItem label="参考附件" prop="fileUrl">
        <div class="w-full">
          <FileUpload
            ref="fileUploadRef"
            :accept="FILE_TYPES"
            :max-size="10"
            :model-value="formData.fileUrl"
            @update:model-value="handleFileUrlChange"
            @upload-success="handleUploadSuccess"
          />
          <ElButton :disabled="!formData.fileUrl" :loading="extractLoading" @click="handleExtract">
            <Icon v-if="!extractLoading" icon="ep:document-copy" class="mr-5px" />
            提取文档正文
          </ElButton>
        </div>
      </ElFormItem>
      <ElFormItem label="资料正文" prop="content">
        <template #label>
          <Tooltip message="用于关键词检索，可以手动填写，或从附件提取" title="资料正文" />
        </template>
        <ElInput
          v-model="formData.content"
          :maxlength="CONTENT_MAX_LENGTH"
          :rows="10"
          placeholder="请输入资料正文"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="排序" prop="sort">
        <ElInputNumber v-model="formData.sort" :min="0" :precision="0" class="!w-full" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" :rows="2" placeholder="请输入备注" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading || extractLoading" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
