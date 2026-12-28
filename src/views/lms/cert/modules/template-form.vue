<!-- 证书模板新增和编辑表单 -->
<script lang="ts" setup>
// TODO @AI：整个页面的结构，需要调整下噢；
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCertTemplateSaveReqVO } from '@/api/lms/cert/template'

import { createCertTemplate, getCertTemplate, updateCertTemplate } from '@/api/lms/cert/template'
import { ImageUpload } from '@/components/upload'
import { CertCard } from '@/views/lms/cert/components'

defineOptions({ name: 'LmsCertTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

// TODO @AI：我们项目里，一般不通过这样的方式噢。agents md 里搞下；都是手写的哈；不要 for 循环这种；
const IMAGE_FIELDS = [
  { prop: 'backgroundUrl', label: '底图' },
  { prop: 'logoUrl', label: 'Logo' },
  { prop: 'sealUrl', label: '公章' },
  { prop: 'signatureUrl', label: '签名' }
] as const // 图片字段

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}证书模板`)
const formLoading = ref(false)
const defaultData: LmsCertTemplateSaveReqVO = {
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
const formData = ref<LmsCertTemplateSaveReqVO>({ ...defaultData })
const formRules = reactive<FormRules>({
  name: [{ required: true, whitespace: true, message: '模板名称不能为空', trigger: 'blur' }],
  title: [{ required: true, whitespace: true, message: '证书主标题不能为空', trigger: 'blur' }],
  content: [{ required: true, whitespace: true, message: '正文文案不能为空', trigger: 'blur' }],
  issuerName: [
    { required: true, whitespace: true, message: '颁发机构名称不能为空', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()
const certCardRef = ref<InstanceType<typeof CertCard>>()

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
    formData.value = await getCertTemplate(id)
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
  certCardRef.value?.openPreview(formData.value)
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
      await updateCertTemplate(formData.value)
    } else {
      await createCertTemplate(formData.value)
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
      data-testid="lms-cert-tpl-form"
      label-width="100px"
    >
      <ElFormItem label="模板名称" prop="name">
        <ElInput v-model="formData.name" maxlength="64" placeholder="请输入模板名称" />
      </ElFormItem>
      <ElFormItem label="证书主标题" prop="title">
        <ElInput v-model="formData.title" maxlength="30" placeholder="请输入证书主标题" />
      </ElFormItem>
      <ElFormItem label="正文文案" prop="content">
        <ElInput
          v-model="formData.content"
          :rows="4"
          maxlength="500"
          placeholder="请输入正文文案"
          show-word-limit
          type="textarea"
        />
        <!-- TODO @AI：tips 里；类似这种的，都处理掉噢；agents md 里面应该有的吧 。 -->
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          支持占位符：{userName} 持证人、{courseName} 课程或计划、{issueDate} 发证日期
        </div>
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
        <ElCol v-for="item in IMAGE_FIELDS" :key="item.prop" :md="12" :xs="24">
          <ElFormItem :label="item.label" :prop="item.prop">
            <ImageUpload
              v-model="formData[item.prop]"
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
  <CertCard ref="certCardRef" />
</template>
