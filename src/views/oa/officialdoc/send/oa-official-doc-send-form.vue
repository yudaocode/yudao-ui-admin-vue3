<script setup lang="ts">
import type { OaOfficialDocSendRespVO } from '@/api/oa/officialdoc/send'
import type { OaOfficialDocTemplateRespVO } from '@/api/oa/officialdoc/template'
import type { FormInstance, FormRules } from 'element-plus'

import {
  createOfficialDocSend,
  getOfficialDocSend,
  updateOfficialDocSend
} from '@/api/oa/officialdoc/send'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { getOfficialDocTemplate } from '@/api/oa/officialdoc/template'
import { formatDateTime } from '@/utils/date'
import { useUserStore } from '@/store/modules/user'
import { DeptSelect } from '@/views/system/dept/components'

import { OaOfficialDocTemplateSelect } from '../template/components'
import { OaOfficialDocPreview } from '../components'

defineOptions({ name: 'OaOfficialDocSendForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const userStore = useUserStore()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<Partial<OaOfficialDocSendRespVO>>({
  year: new Date().getFullYear(),
  sequence: undefined,
  secrecyLevel: 0,
  urgencyLevel: 0,
  disclosureType: 0,
  issueTime: formatDateTime(new Date()),
  sendDeptId: userStore.getUser.deptId,
  mainDeptIds: [],
  copyDeptIds: [],
  fileUrls: [],
  content: '',
  formalFileUrl: ''
})
const formRules = reactive<FormRules>({
  templateId: [{ required: true, message: '套红模板不能为空', trigger: 'change' }],
  title: [{ required: true, message: '公文标题不能为空', trigger: 'blur' }],
  secrecyLevel: [{ required: true, message: '密级不能为空', trigger: 'change' }],
  urgencyLevel: [{ required: true, message: '紧急程度不能为空', trigger: 'change' }],
  disclosureType: [{ required: true, message: '公开类别不能为空', trigger: 'change' }],
  issueTime: [{ required: true, message: '发文日期不能为空', trigger: 'change' }],
  sendDeptId: [{ required: true, message: '发文部门不能为空', trigger: 'change' }],
  mainDeptIds: [{ required: true, message: '主送部门不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const selectedTemplate = ref<OaOfficialDocTemplateRespVO>() // 当前模板详情，用于文号和预览

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formLoading.value = true
  try {
    // 修改时，设置数据
    if (id) {
      formData.value.id = id
      formData.value = await getOfficialDocSend(id)
      if (formData.value.templateId) {
        selectedTemplate.value = await getOfficialDocTemplate(formData.value.templateId)
      }
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 保存草稿，提交审批由列表单独操作 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    // 1. 保存表单
    if (!formData.value.id) {
      formData.value.id = await createOfficialDocSend(formData.value)
    } else {
      await updateOfficialDocSend(formData.value)
    }
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  selectedTemplate.value = undefined
  formData.value = {
    year: new Date().getFullYear(),
    sequence: undefined,
    secrecyLevel: 0,
    urgencyLevel: 0,
    disclosureType: 0,
    issueTime: formatDateTime(new Date()),
    sendDeptId: userStore.getUser.deptId,
    mainDeptIds: [],
    copyDeptIds: [],
    fileUrls: [],
    content: '',
    formalFileUrl: ''
  }
  formRef.value?.resetFields()
}

/** 切换套红模板 */
async function handleTemplateChange() {
  const templateId = formData.value.templateId
  selectedTemplate.value = undefined
  formData.value.noPrefix = undefined
  if (!templateId) {
    return
  }
  formLoading.value = true
  try {
    const template = await getOfficialDocTemplate(templateId)
    selectedTemplate.value = template
    formData.value.noPrefix = template.noPrefix
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="90%">
    <div class="grid grid-cols-1 gap-20px xl:grid-cols-2">
      <ElForm
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="110px"
      >
        <ElRow :gutter="20">
          <ElCol :span="12">
            <ElFormItem label="套红模板" prop="templateId">
              <OaOfficialDocTemplateSelect
                v-model="formData.templateId"
                class="!w-1/1"
                @change="handleTemplateChange"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="标题" prop="title">
              <ElInput v-model="formData.title" placeholder="请输入标题" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="字号" prop="noPrefix">
              <ElInput v-model="formData.noPrefix" placeholder="请输入字号" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="年份" prop="year">
              <ElInputNumber v-model="formData.year" :min="1" :max="9999" class="!w-1/1" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="第几号文" prop="sequence">
              <ElInputNumber v-model="formData.sequence" :min="1" class="!w-1/1" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="密级" prop="secrecyLevel">
              <ElSelect v-model="formData.secrecyLevel" placeholder="请选择密级" class="!w-1/1">
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_SECRET_LEVEL)"
                  :key="dict.value"
                  :value="dict.value"
                  :label="dict.label"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="紧急程度" prop="urgencyLevel">
              <ElSelect v-model="formData.urgencyLevel" placeholder="请选择紧急程度" class="!w-1/1">
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_URGENCY_LEVEL)"
                  :key="dict.value"
                  :value="dict.value"
                  :label="dict.label"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="公开类别" prop="disclosureType">
              <ElSelect
                v-model="formData.disclosureType"
                placeholder="请选择公开类别"
                class="!w-1/1"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.OA_OFFICIAL_DOC_PUBLIC_CATEGORY)"
                  :key="dict.value"
                  :value="dict.value"
                  :label="dict.label"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="发文日期" prop="issueTime">
              <ElDatePicker
                v-model="formData.issueTime"
                type="datetime"
                value-format="YYYY-MM-DD HH:mm:ss"
                placeholder="请选择发文日期"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="发文部门" prop="sendDeptId">
              <DeptSelect v-model="formData.sendDeptId" class="!w-1/1" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="主送部门" prop="mainDeptIds">
              <DeptSelect v-model="formData.mainDeptIds" multiple class="!w-1/1" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="抄送部门" prop="copyDeptIds">
              <DeptSelect v-model="formData.copyDeptIds" multiple class="!w-1/1" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="签发人">
              <ElInput :model-value="formData.signerName" disabled />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="附注" prop="remark">
              <ElInput
                v-model="formData.remark"
                placeholder="请输入附注"
                type="textarea"
                :rows="3"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="公文内容" prop="content">
              <Editor v-model="formData.content!" height="480px" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="附件" prop="fileUrls">
              <FileUpload v-model="formData.fileUrls!" :max-number="10" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="正式公文" prop="formalFileUrl">
              <FileUpload v-model="formData.formalFileUrl!" :accept="['pdf']" />
            </ElFormItem>
          </ElCol>
        </ElRow>
      </ElForm>
      <!-- 随表单内容实时更新套红预览 -->
      <div class="min-w-0 overflow-auto">
        <OaOfficialDocPreview :document="formData" :template="selectedTemplate" />
      </div>
    </div>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
