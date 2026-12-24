<script setup lang="ts">
import type { OaMailAccountSaveReqVO } from '@/api/oa/mail/account'
import type { FormInstance, FormRules } from 'element-plus'

import { EMAIL_REGEX } from '@/utils'
import { getIntDictOptions } from '@/utils/dict'
import { createMailAccount, getMailAccount, updateMailAccount } from '@/api/oa/mail/account'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'

import { MailProviderSelect } from '../../provider/components'

defineOptions({ name: 'OaMailAccountForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaMailAccountSaveReqVO>({
  providerId: undefined,
  mail: '',
  username: '',
  password: '',
  defaultStatus: false,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules>({
  mail: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { pattern: EMAIL_REGEX, message: '请输入正确邮箱地址', trigger: 'blur' },
    { max: 255, message: '邮箱地址长度不能超过 255 个字符', trigger: 'blur' }
  ],
  providerId: [{ required: true, message: '请选择邮箱服务', trigger: 'change' }],
  username: [
    { required: true, message: '请输入登录名', trigger: 'blur' },
    { max: 255, message: '登录名长度不能超过 255 个字符', trigger: 'blur' }
  ],
  password: [
    {
      validator: (_rule, value: string, callback) => {
        // 新增时必填，修改时允许留空
        if (!formData.value.id && !value?.trim()) {
          callback(new Error('请输入授权码或密码'))
          return
        }
        callback()
      },
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formLoading.value = true
  try {
    if (id) {
      formData.value.id = id
      // 修改时，设置数据；密码不回显
      formData.value = { ...(await getMailAccount(id)), password: '' }
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 邮箱输入后补充默认登录名 */
function handleMailBlur() {
  if (!formData.value.username) {
    formData.value.username = formData.value.mail
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createMailAccount(formData.value)
    } else {
      await updateMailAccount(formData.value)
    }
    message.success('操作成功')
    formData.value.password = ''
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    providerId: undefined,
    mail: '',
    username: '',
    password: '',
    defaultStatus: false,
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

watch(dialogVisible, (visible) => {
  if (!visible) {
    formData.value.password = ''
  }
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
    <!-- 账号配置 -->
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElFormItem label="邮箱地址" prop="mail">
        <ElInput
          v-model="formData.mail"
          :disabled="!!formData.id"
          placeholder="请输入邮箱地址"
          @blur="handleMailBlur"
        />
      </ElFormItem>
      <ElFormItem label="邮箱服务" prop="providerId">
        <MailProviderSelect v-model="formData.providerId" :disabled="!!formData.id" />
      </ElFormItem>
      <ElFormItem label="登录名" prop="username">
        <ElInput v-model="formData.username" :disabled="!!formData.id" placeholder="请输入登录名" />
      </ElFormItem>
      <ElFormItem label="授权码/密码" prop="password">
        <ElInput
          v-model="formData.password"
          type="password"
          show-password
          autocomplete="new-password"
          :placeholder="formData.id ? '留空表示不修改' : '请输入授权码或密码'"
        />
      </ElFormItem>
      <ElFormItem label="设为默认">
        <ElCheckbox v-model="formData.defaultStatus">默认账号</ElCheckbox>
      </ElFormItem>
      <ElFormItem label="状态">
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
    <!-- 表单操作 -->
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
