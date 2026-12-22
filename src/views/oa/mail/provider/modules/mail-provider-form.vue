<script setup lang="ts">
import type { OaMailProviderSaveReqVO } from '@/api/oa/mail/provider'
import type { FormInstance, FormRules } from 'element-plus'
import { getIntDictOptions } from '@/utils/dict'
import { isServerHost } from '@/utils/validator'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { createMailProvider, getMailProvider, updateMailProvider } from '@/api/oa/mail/provider'

defineOptions({ name: 'OaMailProviderForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗是否展示
const dialogTitle = ref('') // 弹窗标题
const formLoading = ref(false) // 表单加载状态
const protocols = [
  { key: 'imap' as const, label: 'IMAP 收信配置' },
  { key: 'smtp' as const, label: 'SMTP 发信配置' }
] // 协议分组
const formData = ref<OaMailProviderSaveReqVO>({
  name: '',
  imap: {
    host: '',
    port: 993,
    sslEnable: true,
    starttlsEnable: false
  },
  smtp: {
    host: '',
    port: 465,
    sslEnable: true,
    starttlsEnable: false
  },
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules>({
  name: [
    { required: true, message: '请输入名称', trigger: 'blur' },
    { max: 255, message: '名称长度不能超过 255 个字符', trigger: 'blur' }
  ]
})
const hostRules = [
  { required: true, message: '请输入服务器域名', trigger: 'blur' },
  {
    validator: (_rule: unknown, value: string, callback: (error?: Error) => void) =>
      callback(isServerHost(value) ? undefined : new Error('请输入有效的服务器域名或 IP 地址')),
    trigger: 'blur'
  }
]
const formRef = ref<FormInstance>() // 表单 Ref

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getMailProvider(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 切换连接加密方式 */
function handleSecurityChange(protocol: string, sslEnable: boolean) {
  const config = protocol === 'imap' ? formData.value.imap : formData.value.smtp
  config.sslEnable = sslEnable
  config.starttlsEnable = !sslEnable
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
      await createMailProvider(formData.value)
    } else {
      await updateMailProvider(formData.value)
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
  formData.value = {
    name: '',
    imap: {
      host: '',
      port: 993,
      sslEnable: true,
      starttlsEnable: false
    },
    smtp: {
      host: '',
      port: 465,
      sslEnable: true,
      starttlsEnable: false
    },
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
    <!-- 邮箱服务配置 -->
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入邮箱服务名称" />
      </ElFormItem>
      <template v-for="protocol in protocols" :key="protocol.key">
        <ElDivider content-position="left">{{ protocol.label }}</ElDivider>
        <ElFormItem label="服务器域名" :prop="protocol.key + '.host'" :rules="hostRules">
          <ElInput v-model="formData[protocol.key].host" placeholder="请输入服务器域名" />
        </ElFormItem>
        <ElFormItem label="端口">
          <ElInputNumber v-model="formData[protocol.key].port" :min="1" :max="65535" />
        </ElFormItem>
        <ElFormItem label="连接加密">
          <ElRadioGroup
            :model-value="formData[protocol.key].sslEnable"
            @change="(value) => handleSecurityChange(protocol.key, Boolean(value))"
          >
            <ElRadio :value="true">SSL</ElRadio>
            <ElRadio :value="false">STARTTLS</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
      </template>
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
