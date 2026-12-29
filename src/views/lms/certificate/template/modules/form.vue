<!-- 证书模板新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCertificateTemplateSaveReqVO } from '@/api/lms/certificate/template'

import {
  createCertificateTemplate,
  getCertificateTemplate,
  updateCertificateTemplate
} from '@/api/lms/certificate/template'
import { ImageUpload } from '@/components/upload'
import { CertificateCard } from '@/views/lms/certificate/components'

defineOptions({ name: 'LmsCertificateTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}证书模板`)
const formLoading = ref(false)
const defaultData: LmsCertificateTemplateSaveReqVO = {
  name: '',
  title: '',
  content: '',
  issuerName: '',
  backgroundUrl: '',
  logoUrl: '',
  sealUrl: '',
  signatureUrl: '',
  signerName: ''
}
const formData = ref<LmsCertificateTemplateSaveReqVO>({ ...defaultData })
const formRules = reactive<FormRules>({
  name: [{ required: true, whitespace: true, message: '模板名称不能为空', trigger: 'blur' }],
  title: [{ required: true, whitespace: true, message: '证书主标题不能为空', trigger: 'blur' }],
  content: [{ required: true, whitespace: true, message: '正文文案不能为空', trigger: 'blur' }],
  issuerName: [
    { required: true, whitespace: true, message: '颁发机构名称不能为空', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()
const certificateCardRef = ref<InstanceType<typeof CertificateCard>>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const template = await getCertificateTemplate(id)
    if (!template) {
      message.error('证书模板不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = template
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 预览模板 */
async function handlePreview() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  certificateCardRef.value?.openPreview(formData.value)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateCertificateTemplate(formData.value)
    } else {
      await createCertificateTemplate(formData.value)
    }
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="800">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-certificate-template-form"
      label-width="110px"
    >
      <ElFormItem label="模板名称" prop="name">
        <ElInput v-model="formData.name" maxlength="64" placeholder="请输入模板名称" />
      </ElFormItem>
      <ElFormItem label="证书主标题" prop="title">
        <ElInput v-model="formData.title" maxlength="30" placeholder="请输入证书主标题" />
      </ElFormItem>
      <ElFormItem label="正文文案" prop="content">
        <template #label>
          <Tooltip
            message="支持占位符：{userName} 持证人、{courseName} 课程或计划、{issueDate} 发证日期"
            title="正文文案"
          />
        </template>
        <ElInput
          v-model="formData.content"
          :rows="4"
          maxlength="500"
          placeholder="请输入正文文案"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="颁发机构" prop="issuerName">
        <ElInput v-model="formData.issuerName" maxlength="50" placeholder="请输入颁发机构" />
      </ElFormItem>
      <ElFormItem label="签发人" prop="signerName">
        <ElInput
          v-model="formData.signerName"
          maxlength="30"
          placeholder="请输入签发人姓名及职务"
        />
      </ElFormItem>
      <ElRow :gutter="16">
        <ElCol :md="12" :xs="24">
          <ElFormItem label="底图" prop="backgroundUrl">
            <ImageUpload
              v-model="formData.backgroundUrl"
              :accept="['png', 'jpg', 'jpeg']"
              height="90px"
              width="140px"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :md="12" :xs="24">
          <ElFormItem label="Logo" prop="logoUrl">
            <ImageUpload
              v-model="formData.logoUrl"
              :accept="['png', 'jpg', 'jpeg']"
              height="90px"
              width="140px"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :md="12" :xs="24">
          <ElFormItem label="公章" prop="sealUrl">
            <ImageUpload
              v-model="formData.sealUrl"
              :accept="['png', 'jpg', 'jpeg']"
              height="90px"
              width="140px"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :md="12" :xs="24">
          <ElFormItem label="签名" prop="signatureUrl">
            <ImageUpload
              v-model="formData.signatureUrl"
              :accept="['png', 'jpg', 'jpeg']"
              height="90px"
              width="140px"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton :disabled="formLoading" @click="handlePreview">预 览</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <!-- 预览弹窗 -->
  <CertificateCard ref="certificateCardRef" />
</template>
