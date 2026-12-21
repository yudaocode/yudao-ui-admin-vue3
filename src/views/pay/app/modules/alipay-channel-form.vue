<!-- 支付宝支付渠道新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PayChannelRespVO } from '@/api/pay/channel'

import { createChannel, getChannel, updateChannel } from '@/api/pay/channel'
import { InputUpload } from '@/components/upload'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'AlipayChannelForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}支付渠道`)
const formLoading = ref(false)
const formData = ref<any>({
  appId: '',
  code: '',
  status: undefined,
  feeRate: undefined,
  remark: '',
  config: {
    appId: '',
    serverUrl: null,
    signType: '',
    mode: null,
    privateKey: '',
    alipayPublicKey: '',
    appCertContent: '',
    alipayPublicCertContent: '',
    rootCertContent: '',
    encryptType: '',
    encryptKey: ''
  }
})
const formRules = reactive<FormRules>({
  feeRate: [{ required: true, message: '请输入渠道费率', trigger: 'blur' }],
  status: [{ required: true, message: '渠道状态不能为空', trigger: 'blur' }],
  'config.appId': [{ required: true, message: '请输入开放平台上创建的应用的 ID', trigger: 'blur' }],
  'config.serverUrl': [{ required: true, message: '请传入网关地址', trigger: 'blur' }],
  'config.signType': [{ required: true, message: '请传入签名算法类型', trigger: 'blur' }],
  'config.mode': [{ required: true, message: '公钥类型不能为空', trigger: 'blur' }],
  'config.privateKey': [{ required: true, message: '请输入商户私钥', trigger: 'blur' }],
  'config.alipayPublicKey': [
    { required: true, message: '请输入支付宝公钥字符串', trigger: 'blur' }
  ],
  'config.appCertContent': [{ required: true, message: '请上传商户公钥应用证书', trigger: 'blur' }],
  'config.alipayPublicCertContent': [
    { required: true, message: '请上传支付宝公钥证书', trigger: 'blur' }
  ],
  'config.rootCertContent': [{ required: true, message: '请上传指定根证书', trigger: 'blur' }],
  'config.encryptKey': [{ required: true, message: '请输入接口内容加密密钥', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(appId: number, code: string) {
  dialogVisible.value = true
  formLoading.value = true
  resetForm(appId, code)
  try {
    const data = await getChannel(appId, code)
    if (data && data.id) {
      formData.value = data
      formData.value.config = JSON.parse(data.config)
    }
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
    const data = { ...formData.value } as PayChannelRespVO
    data.config = JSON.stringify(formData.value.config)
    if (!data.id) {
      await createChannel(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateChannel(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(appId: number, code: string) {
  formData.value = {
    appId,
    code,
    status: CommonStatusEnum.ENABLE,
    remark: '',
    feeRate: null,
    config: {
      appId: '',
      serverUrl: null,
      signType: 'RSA2',
      mode: null,
      privateKey: '',
      alipayPublicKey: '',
      appCertContent: '',
      alipayPublicCertContent: '',
      rootCertContent: '',
      encryptType: '',
      encryptKey: ''
    }
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <div>
    <Dialog v-model="dialogVisible" :title="title" width="830px">
      <ElForm
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <ElFormItem label="渠道费率" label-width="180px" prop="feeRate">
          <ElInput v-model="formData.feeRate" clearable placeholder="请输入渠道费率">
            <template #append>%</template>
          </ElInput>
        </ElFormItem>
        <ElFormItem label="开放平台 APPID" label-width="180px" prop="config.appId">
          <ElInput v-model="formData.config.appId" clearable placeholder="请输入开放平台 APPID" />
        </ElFormItem>
        <ElFormItem label="渠道状态" label-width="180px" prop="status">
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
        <ElFormItem label="网关地址" label-width="180px" prop="config.serverUrl">
          <ElRadioGroup v-model="formData.config.serverUrl">
            <ElRadio value="https://openapi.alipay.com/gateway.do">线上环境</ElRadio>
            <ElRadio value="https://openapi-sandbox.dl.alipaydev.com/gateway.do">
              沙箱环境
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="算法类型" label-width="180px" prop="config.signType">
          <ElRadioGroup v-model="formData.config.signType">
            <ElRadio key="RSA2" value="RSA2">RSA2</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="公钥类型" label-width="180px" prop="config.mode">
          <ElRadioGroup v-model="formData.config.mode">
            <ElRadio key="公钥模式" :value="1">公钥模式</ElRadio>
            <ElRadio key="证书模式" :value="2">证书模式</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <div v-if="formData.config.mode === 1">
          <ElFormItem label="应用私钥" label-width="180px" prop="config.privateKey">
            <ElInput
              v-model="formData.config.privateKey"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              clearable
              placeholder="请输入应用私钥"
              type="textarea"
            />
          </ElFormItem>
          <ElFormItem label="支付宝公钥" label-width="180px" prop="config.alipayPublicKey">
            <ElInput
              v-model="formData.config.alipayPublicKey"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              clearable
              placeholder="请输入支付宝公钥"
              type="textarea"
            />
          </ElFormItem>
        </div>
        <div v-if="formData.config.mode === 2">
          <ElFormItem label="应用私钥" label-width="180px" prop="config.privateKey">
            <ElInput
              v-model="formData.config.privateKey"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              clearable
              placeholder="请输入应用私钥"
              type="textarea"
            />
          </ElFormItem>
          <ElFormItem label="商户公钥应用证书" label-width="180px" prop="config.appCertContent">
            <InputUpload
              v-model="formData.config.appCertContent"
              :file-upload-props="{ accept: ['crt'] }"
              :textarea-props="{
                autosize: { minRows: 8, maxRows: 8 },
                placeholder: '请上传商户公钥应用证书'
              }"
            />
          </ElFormItem>
          <ElFormItem
            label="支付宝公钥证书"
            label-width="180px"
            prop="config.alipayPublicCertContent"
          >
            <InputUpload
              v-model="formData.config.alipayPublicCertContent"
              :file-upload-props="{ accept: ['crt'] }"
              :textarea-props="{
                autosize: { minRows: 8, maxRows: 8 },
                placeholder: '请上传支付宝公钥证书'
              }"
            />
          </ElFormItem>
          <ElFormItem label="根证书" label-width="180px" prop="config.rootCertContent">
            <InputUpload
              v-model="formData.config.rootCertContent"
              :file-upload-props="{ accept: ['crt'] }"
              :textarea-props="{
                autosize: { minRows: 8, maxRows: 8 },
                placeholder: '请上传根证书'
              }"
            />
          </ElFormItem>
        </div>

        <ElFormItem label="接口内容加密方式" label-width="180px" prop="config.encryptType">
          <ElRadioGroup v-model="formData.config.encryptType">
            <ElRadio key="NONE" label="">无加密</ElRadio>
            <ElRadio key="AES" label="AES">AES</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <div v-if="formData.config.encryptType === 'AES'">
          <ElFormItem label="接口内容加密密钥" label-width="180px" prop="config.encryptKey">
            <ElInput
              v-model="formData.config.encryptKey"
              clearable
              placeholder="请输入接口内容加密密钥"
            />
          </ElFormItem>
        </div>

        <ElFormItem label="备注" label-width="180px" prop="remark">
          <ElInput v-model="formData.remark" :style="{ width: '100%' }" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
