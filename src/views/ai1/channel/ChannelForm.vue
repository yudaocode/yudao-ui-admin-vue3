<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="620px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="124px"
      v-loading="formLoading"
    >
      <el-form-item label="渠道名称" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="请输入渠道名称"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="渠道类型" prop="type">
        <el-select
          v-model="formData.type"
          placeholder="请选择渠道类型"
          class="!w-full"
          :disabled="formType === 'update'"
          @change="handleTypeChange"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_CHANNEL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>

      <!-- 凭证配置：飞书、钉钉、企业微信 -->
      <template v-if="formData.type && !isMail">
        <el-form-item label="Webhook 地址" prop="config.webhookUrl">
          <el-input
            v-model="formData.config.webhookUrl"
            type="textarea"
            :rows="2"
            :placeholder="webhookPlaceholder"
            maxlength="1024"
          />
        </el-form-item>
        <el-form-item v-if="isSecretSupported" label="加签密钥" prop="config.secret">
          <el-input
            v-model="formData.config.secret"
            placeholder="机器人的安全设置选择「加签」时填写，没有开启可以不填"
            maxlength="255"
            clearable
          />
        </el-form-item>
      </template>
      <!-- 凭证配置：邮件 -->
      <template v-if="isMail">
        <el-form-item label="SMTP 主机" prop="config.host">
          <el-input v-model="formData.config.host" placeholder="例如 smtp.qq.com" maxlength="255" />
        </el-form-item>
        <el-form-item label="SMTP 端口" prop="config.port">
          <el-input-number
            v-model="formData.config.port"
            :min="1"
            :max="65535"
            :precision="0"
            controls-position="right"
            class="!w-160px"
          />
          <el-checkbox v-model="formData.config.sslEnable" class="ml-16px">开启 SSL</el-checkbox>
        </el-form-item>
        <el-form-item label="SMTP 账号" prop="config.username">
          <el-input
            v-model="formData.config.username"
            placeholder="例如 notice@example.com"
            maxlength="255"
          />
        </el-form-item>
        <el-form-item label="SMTP 密码" prop="config.password">
          <el-input
            v-model="formData.config.password"
            placeholder="请输入 SMTP 密码或授权码"
            maxlength="255"
            show-password
          />
        </el-form-item>
        <el-form-item label="发件人邮箱" prop="config.from">
          <el-input
            v-model="formData.config.from"
            placeholder="不填时使用 SMTP 账号"
            maxlength="255"
            clearable
          />
        </el-form-item>
        <el-form-item label="收件人邮箱" prop="config.receivers">
          <el-select
            v-model="formData.config.receivers"
            multiple
            filterable
            allow-create
            default-first-option
            :reserve-keyword="false"
            :multiple-limit="RECEIVER_MAX_COUNT"
            no-data-text="输入邮箱后按回车添加"
            placeholder="输入邮箱后按回车添加，可以添加多个"
            class="!w-full"
          />
        </el-form-item>
      </template>

      <el-form-item label="状态" prop="status">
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
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="2"
          placeholder="请输入备注"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>
      <el-form-item v-if="formData.type" label="检测连接">
        <div class="w-full">
          <el-button :loading="checkLoading" @click="handleCheck">
            <Icon v-if="!checkLoading" icon="ep:connection" class="mr-5px" /> 检测连接
          </el-button>
          <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
            {{
              isMail
                ? '只做 SMTP 连接与认证，不会发信'
                : '会往群里发一条测试消息；按当前表单的配置检测，不保存'
            }}
          </span>
          <div
            v-if="checkResult"
            class="mt-8px break-all text-13px leading-20px"
            :class="
              checkResult.success
                ? 'text-[var(--el-color-success)]'
                : 'text-[var(--el-color-danger)]'
            "
          >
            {{ checkResult.success ? '连接正常' : '连接异常' }}：{{ checkResult.message }}
          </div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { ChannelApi, Channel, ChannelCheckResult } from '@/api/ai1/channel'
import { AiChannelTypeEnum } from '@/views/ai1/utils/constants'

/** AI 消息渠道表单：一行一个字段，凭证配置随渠道类型切换；可以按当前表单检测连接 */
defineOptions({ name: 'AiChannelForm' })

const RECEIVER_MAX_COUNT = 20 // 收件人数量上限，与后端一致
const MAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/ // 邮箱的格式
const WEBHOOK_PLACEHOLDERS: Record<number, string> = {
  [AiChannelTypeEnum.FEISHU]: '例如 https://open.feishu.cn/open-apis/bot/v2/hook/xxxx',
  [AiChannelTypeEnum.DING_TALK]: '例如 https://oapi.dingtalk.com/robot/send?access_token=xxxx',
  [AiChannelTypeEnum.WE_COM]: '例如 https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx'
} // Webhook 地址的输入提示

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = (): Channel => ({
  id: undefined,
  name: '',
  type: undefined,
  config: {},
  status: CommonStatusEnum.ENABLE,
  remark: undefined
})
const formData = ref<Channel>(createFormData())
const isMail = computed(() => formData.value.type === AiChannelTypeEnum.MAIL) // 是否邮件渠道
const isSecretSupported = computed(
  () =>
    formData.value.type === AiChannelTypeEnum.FEISHU ||
    formData.value.type === AiChannelTypeEnum.DING_TALK
) // 是否支持加签密钥：企业微信群机器人没有加签
const webhookPlaceholder = computed(
  () => WEBHOOK_PLACEHOLDERS[formData.value.type!] || '请输入群机器人的 Webhook 地址'
)
const formRules = reactive({
  name: [{ required: true, message: '渠道名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '渠道类型不能为空', trigger: 'change' }],
  'config.webhookUrl': [
    { required: true, message: 'Webhook 地址不能为空', trigger: 'blur' },
    { pattern: /^https?:\/\/\S+$/i, message: 'Webhook 地址只支持 http / https', trigger: 'blur' }
  ],
  'config.host': [{ required: true, message: 'SMTP 主机不能为空', trigger: 'blur' }],
  'config.port': [{ required: true, message: 'SMTP 端口不能为空', trigger: 'blur' }],
  'config.username': [{ required: true, message: 'SMTP 账号不能为空', trigger: 'blur' }],
  'config.password': [{ required: true, message: 'SMTP 密码不能为空', trigger: 'blur' }],
  'config.from': [{ pattern: MAIL_PATTERN, message: '发件人邮箱格式不正确', trigger: 'blur' }],
  'config.receivers': [
    { required: true, type: 'array', message: '收件人邮箱不能为空', trigger: 'change' },
    {
      validator: (_rule: any, value: string[] | undefined, callback: (error?: Error) => void) => {
        const invalid = (value || []).find((item) => !MAIL_PATTERN.test(item))
        callback(invalid ? new Error(`收件人邮箱格式不正确：${invalid}`) : undefined)
      },
      trigger: 'change'
    }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

const checkLoading = ref(false) // 检测连接的加载中
const checkResult = ref<ChannelCheckResult>() // 检测连接的结果

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    const openedFormData = formData.value // 本次打开的表单：期间重新打开弹窗会被替换
    try {
      const data = await ChannelApi.getChannelMy(id)
      if (formData.value !== openedFormData) return
      // 渠道已被删除：提示后关闭弹窗，并刷新列表
      // TODO @AI：这种有点过度了，要不看看对齐下 file config 的管理？
      if (!data) {
        message.error('渠道不存在')
        dialogVisible.value = false
        emit('success')
        return
      }
      formData.value = { ...data, config: data.config || {} }
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 切换渠道类型：清空凭证配置；邮件默认 465 端口并开启 SSL */
const handleTypeChange = () => {
  formData.value.config =
    formData.value.type === AiChannelTypeEnum.MAIL
      ? { port: 465, sslEnable: true, receivers: [] }
      : {}
  checkResult.value = undefined
  nextTick(() => formRef.value?.clearValidate())
}

/** 检测连接：按当前表单的配置检测，不保存 */
const handleCheck = async () => {
  await formRef.value.validate()
  checkLoading.value = true
  try {
    checkResult.value = await ChannelApi.testChannel({ ...formData.value })
  } finally {
    checkLoading.value = false
  }
}

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value }
    if (formType.value === 'create') {
      await ChannelApi.createChannelMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await ChannelApi.updateChannelMy(data)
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
const resetForm = () => {
  formData.value = createFormData()
  checkResult.value = undefined
  formRef.value?.resetFields()
}
</script>
