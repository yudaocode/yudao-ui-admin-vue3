<script setup lang="ts">
import type { OaMailAccountSaveReqVO } from '@/api/oa/mail/account'
import type { FormInstance, FormRules } from 'element-plus'
import { getIntDictOptions } from '@/utils/dict'
import { createMailAccount, getMailAccount, updateMailAccount } from '@/api/oa/mail/account'
import { MailProviderSelect } from '../../provider/components'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'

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
    { type: 'email', message: '请输入正确邮箱地址', trigger: 'blur' }
  ],
  providerId: [{ required: true, message: '请选择邮箱服务', trigger: 'change' }],
  username: [{ required: true, message: '请输入登录名', trigger: 'blur' }],
  password: [{ validator: validatePassword, trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 校验新增账号的授权码或密码，修改时允许留空 */
function validatePassword(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (!formData.value.id && !value?.trim()) {
    callback(new Error('请输入授权码或密码'))
    return
  }
  callback()
}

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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createMailAccount(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateMailAccount(formData.value)
      message.success(t('common.updateSuccess'))
    }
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

/** 关闭时清理当前凭据 */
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
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <el-form-item label="邮箱地址" prop="mail">
        <el-input
          v-model="formData.mail"
          :disabled="!!formData.id"
          placeholder="请输入邮箱地址"
          @blur="handleMailBlur"
        />
      </el-form-item>
      <el-form-item label="邮箱服务" prop="providerId">
        <MailProviderSelect v-model="formData.providerId" :disabled="!!formData.id" />
      </el-form-item>
      <el-form-item label="登录名" prop="username">
        <el-input
          v-model="formData.username"
          :disabled="!!formData.id"
          placeholder="请输入登录名"
        />
      </el-form-item>
      <el-form-item label="授权码/密码" prop="password">
        <el-input
          v-model="formData.password"
          type="password"
          show-password
          autocomplete="new-password"
          :placeholder="formData.id ? '留空表示不修改' : '请输入授权码或密码'"
        />
      </el-form-item>
      <el-form-item label="设为默认">
        <el-checkbox v-model="formData.defaultStatus">默认账号</el-checkbox>
      </el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <!-- 表单操作 -->
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
