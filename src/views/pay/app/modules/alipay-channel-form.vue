<!-- 支付宝支付渠道新增和编辑表单 -->
<script lang="ts" setup>
import type {
  FormInstance,
  FormRules,
  UploadRequestHandler,
  UploadRequestOptions
} from 'element-plus'

import type { PayChannelRespVO } from '@/api/pay/channel'

import { createChannel, getChannel, updateChannel } from '@/api/pay/channel'
import { CommonStatusEnum } from '@/utils/constants'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'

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
const fileAccept = '.crt'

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
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    const data = { ...formData.value } as unknown as PayChannelRespVO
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

/** 校验证书文件的格式和大小 */
function fileBeforeUpload(file: File) {
  const format = '.' + file.name.split('.')[1]
  if (format !== fileAccept) {
    message.error(`请上传指定格式"${fileAccept}"文件`)
    return false
  }
  const isRightSize = file.size / 1024 / 1024 < 2
  if (!isRightSize) {
    message.error('文件大小超过 2MB')
  }
  return isRightSize
}

/** 读取证书文件内容 */
function readCertFile(
  event: UploadRequestOptions,
  setContent: (content: string) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const readFile = new FileReader()
    readFile.onload = (e) => {
      setContent(String(e.target?.result || ''))
      resolve()
    }
    readFile.onerror = () => reject(readFile.error)
    readFile.readAsText(event.file)
  })
}

const appCertUpload: UploadRequestHandler = (event) => {
  return readCertFile(event, (content) => {
    formData.value.config.appCertContent = content
  })
}

const alipayPublicCertUpload: UploadRequestHandler = (event) => {
  return readCertFile(event, (content) => {
    formData.value.config.alipayPublicCertContent = content
  })
}

const rootCertUpload: UploadRequestHandler = (event) => {
  return readCertFile(event, (content) => {
    formData.value.config.rootCertContent = content
  })
}

defineExpose({ open })
</script>

<template>
  <div>
    <Dialog v-model="dialogVisible" :title="title" width="830px">
      <el-form
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="渠道费率" label-width="180px" prop="feeRate">
          <el-input v-model="formData.feeRate" clearable placeholder="请输入渠道费率">
            <template #append>%</template>
          </el-input>
        </el-form-item>
        <el-form-item label="开放平台 APPID" label-width="180px" prop="config.appId">
          <el-input v-model="formData.config.appId" clearable placeholder="请输入开放平台 APPID" />
        </el-form-item>
        <el-form-item label="渠道状态" label-width="180px" prop="status">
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
        <el-form-item label="网关地址" label-width="180px" prop="config.serverUrl">
          <el-radio-group v-model="formData.config.serverUrl">
            <el-radio value="https://openapi.alipay.com/gateway.do">线上环境</el-radio>
            <el-radio value="https://openapi-sandbox.dl.alipaydev.com/gateway.do">
              沙箱环境
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="算法类型" label-width="180px" prop="config.signType">
          <el-radio-group v-model="formData.config.signType">
            <el-radio key="RSA2" value="RSA2">RSA2</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="公钥类型" label-width="180px" prop="config.mode">
          <el-radio-group v-model="formData.config.mode">
            <el-radio key="公钥模式" :value="1">公钥模式</el-radio>
            <el-radio key="证书模式" :value="2">证书模式</el-radio>
          </el-radio-group>
        </el-form-item>
        <div v-if="formData.config.mode === 1">
          <el-form-item label="应用私钥" label-width="180px" prop="config.privateKey">
            <el-input
              v-model="formData.config.privateKey"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              clearable
              placeholder="请输入应用私钥"
              type="textarea"
            />
          </el-form-item>
          <el-form-item label="支付宝公钥" label-width="180px" prop="config.alipayPublicKey">
            <el-input
              v-model="formData.config.alipayPublicKey"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              clearable
              placeholder="请输入支付宝公钥"
              type="textarea"
            />
          </el-form-item>
        </div>
        <div v-if="formData.config.mode === 2">
          <el-form-item label="应用私钥" label-width="180px" prop="config.privateKey">
            <el-input
              v-model="formData.config.privateKey"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              clearable
              placeholder="请输入应用私钥"
              type="textarea"
            />
          </el-form-item>
          <el-form-item label="商户公钥应用证书" label-width="180px" prop="config.appCertContent">
            <el-input
              v-model="formData.config.appCertContent"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              placeholder="请上传商户公钥应用证书"
              readonly
              type="textarea"
            />
          </el-form-item>
          <el-form-item label="" label-width="180px">
            <el-upload
              ref="privateKeyContentFile"
              :accept="fileAccept"
              :before-upload="fileBeforeUpload"
              :http-request="appCertUpload"
              :limit="1"
              action=""
            >
              <el-button type="primary">
                <Icon class="mr-5px" icon="ep:upload" />
                点击上传
              </el-button>
            </el-upload>
          </el-form-item>
          <el-form-item
            label="支付宝公钥证书"
            label-width="180px"
            prop="config.alipayPublicCertContent"
          >
            <el-input
              v-model="formData.config.alipayPublicCertContent"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              placeholder="请上传支付宝公钥证书"
              readonly
              type="textarea"
            />
          </el-form-item>
          <el-form-item label="" label-width="180px">
            <el-upload
              ref="privateCertContentFile"
              :accept="fileAccept"
              :before-upload="fileBeforeUpload"
              :http-request="alipayPublicCertUpload"
              :limit="1"
              action=""
            >
              <el-button type="primary">
                <Icon class="mr-5px" icon="ep:upload" />
                点击上传
              </el-button>
            </el-upload>
          </el-form-item>
          <el-form-item label="根证书" label-width="180px" prop="config.rootCertContent">
            <el-input
              v-model="formData.config.rootCertContent"
              :autosize="{ minRows: 8, maxRows: 8 }"
              :style="{ width: '100%' }"
              placeholder="请上传根证书"
              readonly
              type="textarea"
            />
          </el-form-item>
          <el-form-item label="" label-width="180px">
            <el-upload
              ref="privateCertContentFile"
              :accept="fileAccept"
              :before-upload="fileBeforeUpload"
              :http-request="rootCertUpload"
              :limit="1"
              action=""
            >
              <el-button type="primary">
                <Icon class="mr-5px" icon="ep:upload" />
                点击上传
              </el-button>
            </el-upload>
          </el-form-item>
        </div>

        <el-form-item label="接口内容加密方式" label-width="180px" prop="config.encryptType">
          <el-radio-group v-model="formData.config.encryptType">
            <el-radio key="NONE" label="">无加密</el-radio>
            <el-radio key="AES" label="AES">AES</el-radio>
          </el-radio-group>
        </el-form-item>
        <div v-if="formData.config.encryptType === 'AES'">
          <el-form-item label="接口内容加密密钥" label-width="180px" prop="config.encryptKey">
            <el-input
              v-model="formData.config.encryptKey"
              clearable
              placeholder="请输入接口内容加密密钥"
            />
          </el-form-item>
        </div>

        <el-form-item label="备注" label-width="180px" prop="remark">
          <el-input v-model="formData.remark" :style="{ width: '100%' }" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </div>
</template>
