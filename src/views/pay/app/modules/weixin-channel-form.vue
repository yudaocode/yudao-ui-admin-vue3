<!-- 微信支付渠道新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PayChannelRespVO } from '@/api/pay/channel'

import { createChannel, getChannel, updateChannel } from '@/api/pay/channel'
import { InputUpload } from '@/components/upload'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'WeixinChannelForm' })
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
    mchId: '',
    apiVersion: '',
    mchKey: '',
    keyContent: '',
    privateKeyContent: '',
    certSerialNo: '',
    apiV3Key: '',
    publicKeyContent: '',
    publicKeyId: ''
  }
})
const formRules = reactive<FormRules>({
  feeRate: [{ required: true, message: '请输入渠道费率', trigger: 'blur' }],
  status: [{ required: true, message: '渠道状态不能为空', trigger: 'blur' }],
  'config.mchId': [{ required: true, message: '请传入商户号', trigger: 'blur' }],
  'config.appId': [{ required: true, message: '请输入公众号APPID', trigger: 'blur' }],
  'config.apiVersion': [{ required: true, message: 'API版本不能为空', trigger: 'blur' }],
  'config.mchKey': [{ required: true, message: '请输入商户密钥', trigger: 'blur' }],
  'config.keyContent': [
    { required: true, message: '请上传 apiclient_cert.p12 证书', trigger: 'blur' }
  ],
  'config.privateKeyContent': [
    { required: true, message: '请上传 apiclient_key.pem 证书', trigger: 'blur' }
  ],
  'config.certSerialNo': [{ required: true, message: '请输入证书序列号', trigger: 'blur' }],
  'config.publicKeyId': [{ required: true, message: '请输入公钥 ID', trigger: 'blur' }],
  'config.apiV3Key': [{ required: true, message: '请上传 api V3 密钥值', trigger: 'blur' }]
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
    feeRate: undefined,
    remark: '',
    config: {
      appId: '',
      mchId: '',
      apiVersion: '',
      mchKey: '',
      keyContent: '',
      privateKeyContent: '',
      certSerialNo: '',
      apiV3Key: '',
      publicKeyContent: '',
      publicKeyId: ''
    }
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <div>
    <Dialog v-model="dialogVisible" :title="title" width="800px">
      <ElForm
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="120px"
      >
        <ElFormItem label="渠道费率" label-width="180px" prop="feeRate">
          <ElInput
            v-model="formData.feeRate"
            :style="{ width: '100%' }"
            clearable
            placeholder="请输入渠道费率"
          >
            <template #append>%</template>
          </ElInput>
        </ElFormItem>
        <ElFormItem label="微信 APPID" label-width="180px" prop="config.appId">
          <ElInput
            v-model="formData.config.appId"
            :style="{ width: '100%' }"
            clearable
            placeholder="请输入微信 APPID"
          />
        </ElFormItem>
        <ElFormItem label-width="180px">
          <a
            href="https://pay.weixin.qq.com/index.php/extend/merchant_appid/mapay_platform/account_manage"
            target="_blank"
          >
            前往微信商户平台查看 APPID
          </a>
        </ElFormItem>
        <ElFormItem label="商户号" label-width="180px" prop="config.mchId">
          <ElInput v-model="formData.config.mchId" :style="{ width: '100%' }" />
        </ElFormItem>

        <ElFormItem label-width="180px">
          <a href="https://pay.weixin.qq.com/index.php/extend/pay_setting" target="_blank">
            前往微信商户平台查看商户号
          </a>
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
        <ElFormItem label="API 版本" label-width="180px" prop="config.apiVersion">
          <ElRadioGroup v-model="formData.config.apiVersion">
            <ElRadio value="v2">v2</ElRadio>
            <ElRadio value="v3">v3</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <div v-if="formData.config.apiVersion === 'v2'">
          <ElFormItem label="商户密钥" label-width="180px" prop="config.mchKey">
            <ElInput v-model="formData.config.mchKey" clearable placeholder="请输入商户密钥" />
          </ElFormItem>
          <ElFormItem label="apiclient_cert.p12 证书" label-width="180px" prop="config.keyContent">
            <InputUpload
              v-model="formData.config.keyContent"
              :file-upload-props="{ accept: ['p12'], returnTextType: 'base64' }"
              :textarea-props="{
                autosize: { minRows: 2, maxRows: 4 },
                placeholder: '请上传 apiclient_cert.p12 证书'
              }"
            />
          </ElFormItem>
        </div>
        <div v-if="formData.config.apiVersion === 'v3'">
          <ElFormItem label="API V3 密钥" label-width="180px" prop="config.apiV3Key">
            <ElInput
              v-model="formData.config.apiV3Key"
              clearable
              placeholder="请输入 API V3 密钥"
            />
          </ElFormItem>
          <ElFormItem
            label="apiclient_key.pem 证书"
            label-width="180px"
            prop="config.privateKeyContent"
          >
            <InputUpload
              v-model="formData.config.privateKeyContent"
              :file-upload-props="{ accept: ['pem'] }"
              :textarea-props="{
                autosize: { minRows: 2, maxRows: 4 },
                placeholder: '请上传 apiclient_key.pem 证书'
              }"
            />
          </ElFormItem>
          <ElFormItem label="证书序列号" label-width="180px" prop="config.certSerialNo">
            <ElInput
              v-model="formData.config.certSerialNo"
              clearable
              placeholder="请输入证书序列号"
            />
          </ElFormItem>
          <ElFormItem label-width="180px">
            <a
              href="https://pay.weixin.qq.com/index.php/core/cert/api_cert#/api-cert-manage"
              target="_blank"
            >
              前往微信商户平台查看证书序列号
            </a>
          </ElFormItem>
          <ElFormItem
            label="public_key.pem 证书"
            label-width="180px"
            prop="config.publicKeyContent"
          >
            <InputUpload
              v-model="formData.config.publicKeyContent"
              :file-upload-props="{ accept: ['pem'] }"
              :textarea-props="{
                autosize: { minRows: 2, maxRows: 4 },
                placeholder: '请上传 public_key.pem 证书'
              }"
            />
          </ElFormItem>
          <ElFormItem label="公钥 ID" label-width="180px" prop="config.publicKeyId">
            <ElInput v-model="formData.config.publicKeyId" clearable placeholder="请输入公钥 ID" />
          </ElFormItem>
          <ElFormItem label-width="180px">
            <a href="https://pay.weixin.qq.com/doc/v3/merchant/4012153196" target="_blank">
              微信支付公钥产品简介及使用说明
            </a>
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
