<!-- 邮件模板新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'
import type { MailTemplateSaveReqVO } from '@/api/system/mail/template'

import { getSimpleMailAccountList } from '@/api/system/mail/account'
import { createMailTemplate, getMailTemplate, updateMailTemplate } from '@/api/system/mail/template'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SystemMailTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}邮件模板`)
const formLoading = ref(false)
const defaultData: Partial<MailTemplateSaveReqVO> = {
  name: '',
  code: '',
  accountId: undefined,
  nickname: '',
  title: '',
  content: '',
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<MailTemplateSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<MailTemplateSaveReqVO>>({
  accountId: [{ required: true, message: '邮箱账号不能为空', trigger: 'change' }],
  code: [{ required: true, message: '模板编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }],
  title: [{ required: true, message: '模板标题不能为空', trigger: 'blur' }],
  content: [{ required: true, message: '模板内容不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const accountList = ref<MailAccountSimpleRespVO[]>([])

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getMailTemplate(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 加载邮箱账号选项
  accountList.value = await getSimpleMailAccountList()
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
    const data = formData.value as MailTemplateSaveReqVO
    if (data.id) {
      await updateMailTemplate(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createMailTemplate(data)
      message.success(t('common.createSuccess'))
    }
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
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" :width="800">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="140px"
    >
      <ElFormItem label="邮箱账号" prop="accountId">
        <ElSelect v-model="formData.accountId" placeholder="请选择邮箱账号">
          <ElOption
            v-for="account in accountList"
            :key="account.id"
            :label="account.mail"
            :value="account.id!"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="模板编码" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入模板编码" />
      </ElFormItem>
      <ElFormItem label="模板名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入模板名称" />
      </ElFormItem>
      <ElFormItem label="发送人名称" prop="nickname">
        <ElInput v-model="formData.nickname" placeholder="请输入发送人名称" />
      </ElFormItem>
      <ElFormItem label="模板标题" prop="title">
        <ElInput v-model="formData.title" placeholder="请输入模板标题" />
      </ElFormItem>
      <ElFormItem label="模板内容" prop="content">
        <Editor v-model="formData.content" />
      </ElFormItem>
      <ElFormItem label="开启状态" prop="status">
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
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
