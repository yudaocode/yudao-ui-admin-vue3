<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="720px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="所属平台" prop="platform">
        <el-select v-model="formData.platform" placeholder="请选择平台" clearable class="!w-1/1">
          <el-option
            v-for="dict in getStrDictOptions(DICT_TYPE.AI_PLATFORM)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="模型供应商" prop="name">
        <el-input v-model="formData.name" placeholder="请输入模型供应商" maxlength="50" />
      </el-form-item>
      <el-form-item label="头像" prop="avatar">
        <UploadImg v-model="formData.avatar" :limit="1" :is-show-tip="false" />
      </el-form-item>
      <el-form-item label="接口地址" prop="url">
        <template #label>
          <Tooltip
            message="选填，自定义 API 地址，如 https://api.deepseek.com/v1"
            title="接口地址"
          />
        </template>
        <el-input v-model="formData.url" placeholder="请输入接口地址" maxlength="200" />
      </el-form-item>
      <el-form-item label="API 密钥" prop="apiKey">
        <template #label>
          <Tooltip
            :message="
              (formType === 'update' ? '留空则保持原密钥不变；' : '') +
              '可填写明文密钥，或 ${OPENAI_API_KEY} 这样的环境变量；${NAME} 只读取服务器的操作系统环境变量，不读取配置文件中的其它配置'
            "
            title="API 密钥"
          />
        </template>
        <!-- 留空表示不修改 -->
        <el-input
          v-model="formData.apiKey"
          :placeholder="formType === 'update' ? '留空则保持原密钥不变' : '请输入 API 密钥'"
          type="password"
          show-password
          autocomplete="new-password"
          maxlength="200"
        />
      </el-form-item>
      <el-form-item label="请求 Header">
        <template #label>
          <Tooltip
            message="值中可使用 {session} 占位符，发起请求时自动替换为当前会话编号，例如 x-opencode-session: {session}"
            title="请求 Header"
          />
        </template>
        <div class="w-full">
          <div
            v-for="(header, index) in headerList"
            :key="index"
            class="mb-8px flex items-center gap-8px"
          >
            <el-input v-model="header.key" placeholder="Header 名称" class="!w-200px" />
            <el-input v-model="header.value" placeholder="Header 值" />
            <el-button link type="danger" @click="headerList.splice(index, 1)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button plain @click="headerList.push({ key: '', value: '' })">
            <Icon icon="ep:plus" class="mr-5px" /> 添加 Header
          </el-button>
        </div>
      </el-form-item>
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
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { getIntDictOptions, getStrDictOptions, DICT_TYPE } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { ModelProviderApi, ModelProviderVO } from '@/api/ai1/model/provider'

/** AI 模型供应商表单 */
defineOptions({ name: 'AiModelProviderForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref({
  id: undefined as number | undefined,
  name: undefined as string | undefined,
  platform: undefined as string | undefined,
  url: undefined as string | undefined,
  apiKey: undefined as string | undefined,
  status: CommonStatusEnum.ENABLE as number,
  remark: undefined as string | undefined,
  avatar: undefined as string | undefined
})
const headerList = ref<{ key: string; value: string }[]>([]) // Header 列表
const formRules = reactive({
  name: [{ required: true, message: '模型供应商不能为空', trigger: 'blur' }],
  platform: [{ required: true, message: '所属平台不能为空', trigger: 'change' }],
  // 创建时必填；修改时留空表示保持原密钥
  apiKey: [
    {
      validator: (_rule: unknown, value: string | undefined, callback: (error?: Error) => void) =>
        formType.value === 'create' && !value
          ? callback(new Error('API 密钥不能为空'))
          : callback(),
      trigger: 'blur'
    }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await ModelProviderApi.getModelProvider(id)
      formData.value = {
        ...data,
        // 仅完整的 ${ENV} 占位符回填，脱敏值和带默认值的占位符均不回填
        apiKey:
          data.apiKey?.match(/^\$\{[a-zA-Z_][a-zA-Z0-9_.-]*\}$/)?.[0] === data.apiKey
            ? data.apiKey
            : undefined
      }
      headerList.value = Object.entries(data.headers || {}).map(([key, value]) => ({
        key,
        value: value as string
      }))
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 校验 Header
  const headers = headerList.value
    .map((item) => ({ key: String(item.key ?? '').trim(), value: item.value }))
    .filter((item) => item.key || item.value)
  if (headers.some((item) => !item.key)) {
    message.warning('Header 名称不能为空')
    return
  }
  const names = headers.map((item) => item.key.toLowerCase())
  if (new Set(names).size !== names.length) {
    message.warning('Header 名称不能重复（不区分大小写）')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    // 传空对象，确保能清空 Header
    const data = {
      ...formData.value,
      headers: Object.fromEntries(headers.map(({ key, value }) => [key, value]))
    } as unknown as ModelProviderVO
    if (formType.value === 'create') {
      await ModelProviderApi.createModelProvider(data)
      message.success(t('common.createSuccess'))
    } else {
      await ModelProviderApi.updateModelProvider(data)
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
  formData.value = {
    id: undefined,
    name: undefined,
    platform: undefined,
    url: undefined,
    apiKey: undefined,
    status: CommonStatusEnum.ENABLE,
    remark: undefined,
    avatar: undefined
  }
  headerList.value = []
  formRef.value?.resetFields()
}
</script>
