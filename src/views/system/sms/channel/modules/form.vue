<!-- 短信渠道新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SmsChannelSaveReqVO } from '@/api/system/sms/channel'

import { createSmsChannel, getSmsChannel, updateSmsChannel } from '@/api/system/sms/channel'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'

defineOptions({ name: 'SystemSmsChannelForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}短信渠道`)
const formLoading = ref(false)
const defaultData: Partial<SmsChannelSaveReqVO> = {
  signature: '',
  code: '',
  status: CommonStatusEnum.ENABLE,
  remark: '',
  apiKey: '',
  apiSecret: '',
  callbackUrl: ''
}
const formData = ref<Partial<SmsChannelSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<SmsChannelSaveReqVO>>({
  signature: [{ required: true, message: '短信签名不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '渠道编码不能为空', trigger: 'change' }],
  status: [{ required: true, message: '启用状态不能为空', trigger: 'blur' }],
  apiKey: [{ required: true, message: '短信 API 的账号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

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
    formData.value = await getSmsChannel(id)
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as SmsChannelSaveReqVO
    if (data.id) {
      await updateSmsChannel(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createSmsChannel(data)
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
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
    >
      <ElFormItem label="短信签名" prop="signature">
        <ElInput v-model="formData.signature" placeholder="请输入短信签名" />
      </ElFormItem>
      <ElFormItem label="渠道编码" prop="code">
        <ElSelect v-model="formData.code" clearable placeholder="请选择渠道编码">
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="启用状态">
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
        <ElInput v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
      <ElFormItem label="短信 API 的账号" prop="apiKey">
        <ElInput v-model="formData.apiKey" placeholder="请输入短信 API 的账号" />
      </ElFormItem>
      <ElFormItem label="短信 API 的密钥" prop="apiSecret">
        <ElInput v-model="formData.apiSecret" placeholder="请输入短信 API 的密钥" />
      </ElFormItem>
      <ElFormItem label="短信发送回调 URL" prop="callbackUrl">
        <ElInput v-model="formData.callbackUrl" placeholder="请输入短信发送回调 URL" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
