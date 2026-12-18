<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MailTemplateSendReqVO } from '@/api/system/mail/template'

import { getMailTemplate, sendMail } from '@/api/system/mail/template'

defineOptions({ name: 'SystemMailTemplateSendForm' })

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<
  MailTemplateSendReqVO & {
    content: string
    params: string[]
    templateParams: Record<string, any>
  }
>({
  content: '',
  params: [],
  toMails: [],
  ccMails: [],
  bccMails: [],
  templateCode: '',
  templateParams: {}
})
const formRules = reactive({
  templateCode: [{ required: true, message: '模版编号不能为空', trigger: 'blur' }],
  toMails: [{ required: true, message: '收件邮箱不能为空', trigger: 'change' }],
  templateParams: {}
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  formLoading.value = true
  try {
    const data = await getMailTemplate(id)
    // 按模板参数生成动态表单项
    formData.value.content = data.content
    formData.value.params = data.params!
    formData.value.templateCode = data.code
    formData.value.templateParams = data.params!.reduce<Record<string, any>>((obj, item) => {
      obj[item] = '' // 给每个动态属性赋值，避免无法读取
      return obj
    }, {})
    formRules.templateParams = data.params!.reduce<Record<string, any>>((obj, item) => {
      obj[item] = { required: true, message: '参数 ' + item + ' 不能为空', trigger: 'blur' }
      return obj
    }, {})
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MailTemplateSendReqVO
    const logId = await sendMail(data)
    if (logId) {
      message.success('提交发送成功！发送结果，见发送日志编号：' + logId)
    }
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    content: '',
    params: [],
    toMails: [],
    ccMails: [],
    bccMails: [],
    templateCode: '',
    templateParams: {}
  }
  formRules.templateParams = {}
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="测试">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="140px"
    >
      <el-form-item label="模板内容" prop="content">
        <Editor :model-value="formData.content" readonly />
      </el-form-item>
      <el-form-item label="收件邮箱" prop="toMails">
        <el-input-tag
          v-model="formData.toMails"
          placeholder="请输入收件邮箱，多个邮箱用回车分隔"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="抄送邮箱" prop="ccMails">
        <el-input-tag
          v-model="formData.ccMails"
          placeholder="请输入抄送邮箱，多个邮箱用回车分隔"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="密送邮箱" prop="bccMails">
        <el-input-tag
          v-model="formData.bccMails"
          placeholder="请输入密送邮箱，多个邮箱用回车分隔"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item
        v-for="param in formData.params"
        :key="param"
        :label="'参数 {' + param + '}'"
        :prop="'templateParams.' + param"
      >
        <el-input
          v-model="formData.templateParams[param]"
          :placeholder="'请输入 ' + param + ' 参数'"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
