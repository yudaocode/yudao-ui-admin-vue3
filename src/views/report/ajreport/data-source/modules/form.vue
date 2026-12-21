<!-- 数据源新增和编辑表单 -->
<script lang="ts" setup>
import type {
  AjDataSourceSaveReqVO,
  AjDataSourceTypeRespVO
} from '@/api/report/ajreport/data-source'
import type { FormInstance } from 'element-plus'

import {
  createDataSource,
  getDataSource,
  getDataSourceTypeList,
  testDataSourceConnection,
  updateDataSource
} from '@/api/report/ajreport/data-source'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import {
  AJ_CODE_PATTERN,
  AJ_DATA_SOURCE_INPUT_TYPE,
  CommonStatusEnum,
  DICT_TYPE
} from '@/utils/constants'

type TypeField = AjDataSourceTypeRespVO['fields'][number] // 连接表单的字段

defineOptions({ name: 'ReportAjDataSourceForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const AJ_HTTP_TYPE = 'http' // HTTP 数据源的类型值
const AUTH_HEADER_PLACEHOLDER = 'JSON 对象，例如说 {"Content-Type":"application/json"}'

/** 第三方鉴权：只有 HTTP 数据源；开启时提交为 config.auth，关闭时不提交 */
interface AuthFormData {
  enabled: boolean
  apiUrl: string
  method: string
  header: string
  body: string
  tokenPath: string
  tokenHeader: string
  tokenPrefix: string
}

/** 表单数据：config 是按类型动态渲染的连接项对象，键名为字段的 name；提交时由 buildConfig 序列化成接口的 config 字符串 */
interface FormData {
  id?: number
  code: string
  name: string
  description?: string
  type: string
  status?: number
  version?: number
  config: Record<string, string>
  auth: AuthFormData
}

const dialogVisible = ref(false)
const isUpdate = ref(false) // 打开时按入口编号确定，详情未返回或加载失败时仍按编辑处理
const title = computed(() => `${isUpdate.value ? '编辑' : '新增'}数据源`)
const formLoading = ref(false)
const testLoading = ref(false)
const testPassed = ref(false) // 当前连接配置是否已测试通过（同源：测试成功后方可保存）

/** 创建表单初始数据 */
function createFormData(): FormData {
  return {
    id: undefined,
    code: '',
    name: '',
    description: '',
    type: '',
    status: CommonStatusEnum.ENABLE,
    version: undefined,
    config: {},
    auth: buildFormAuth()
  }
}

const formData = ref<FormData>(createFormData())
const formRules = reactive({
  type: [{ required: true, message: '数据源类型必选', trigger: 'change' }],
  code: [
    { required: true, message: '数据源编码必填', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '数据源名称必填', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  description: [{ max: 255, message: '不超过255个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const typeList = ref<AjDataSourceTypeRespVO[]>([]) // 各数据源类型的连接项定义：只按 type 查 fields，不作为类型下拉的来源

const typeOptions = computed(() => getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE)) // 类型下拉：宿主字典 report_aj_data_source_type 的启用项，与列表的搜索、展示一致

/** 指定类型的连接项定义 */
function getTypeFields(type: string) {
  return typeList.value.find((item) => item.type === type)?.fields || []
}

const currentFields = computed(() => getTypeFields(formData.value.type)) // 当前类型的连接项定义

const hasPasswordField = computed(() =>
  currentFields.value.some((field) => field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD)
)

/** 连接项变化后，之前的测试结果作废 */
watch(
  () => [formData.value.type, formData.value.config, formData.value.auth],
  () => {
    testPassed.value = false
  },
  { deep: true }
)

/** 按类型的字段定义生成连接项：以字段定义为准，回填已保存的值，缺少的补默认值；口令一律置空，需重新输入 */
function buildFormConfig(type: string, savedConfig?: string) {
  const saved: Record<string, any> = savedConfig ? JSON.parse(savedConfig) : {}
  const config: Record<string, string> = {}
  getTypeFields(type).forEach((field) => {
    const value = field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD ? '' : saved[field.name]
    config[field.name] =
      value === undefined || value === null ? (field.defaultValue ?? '') : String(value)
  })
  return config
}

/** 按已保存的鉴权配置生成鉴权表单：没有时关闭；请求头、请求体不回显（接口已置空），需重新输入 */
function buildFormAuth(savedAuth?: Record<string, any>): AuthFormData {
  return {
    enabled: !!savedAuth,
    apiUrl: savedAuth?.apiUrl ?? '',
    method: savedAuth?.method ?? 'POST',
    header: '',
    body: '',
    tokenPath: savedAuth?.tokenPath ?? '',
    tokenHeader: savedAuth?.tokenHeader ?? 'Authorization',
    tokenPrefix: savedAuth?.tokenPrefix ?? ''
  }
}

/** 切换类型：重置连接项为新类型的默认值 */
function handleTypeChange(type: string) {
  formData.value.config = buildFormConfig(type)
  formData.value.auth = buildFormAuth()
}

/** 鉴权项的必填校验 */
function authRequiredRule(label: string) {
  return [{ required: true, message: label + '必填', trigger: 'blur' }]
}

/** 鉴权请求头、请求体：同口令，已保存的值不回显 */
function getAuthSecretPlaceholder(placeholder: string) {
  return isUpdate.value ? '已保存的值不回显，请重新输入；' + placeholder : placeholder
}

/** 口令框：同 infra 数据源，已保存的口令不回显；修改时需重新输入，留空即保存为空口令 */
function getPasswordPlaceholder(field: TypeField) {
  return isUpdate.value
    ? '已保存的' + field.label + '不回显，请重新输入；留空表示无' + field.label
    : field.placeholder || '请输入' + field.label
}

/** 连接项的校验规则 */
function getFieldRules(field: TypeField) {
  if (!field.required) {
    return []
  }
  return [{ required: true, message: field.label + '必填', trigger: 'blur' }]
}

/** 把连接项拼成 config 的 JSON 字符串；口令之外的文本去掉首尾空格。HTTP 数据源开启鉴权时，另加 auth */
function buildConfig() {
  const config: Record<string, any> = {}
  currentFields.value.forEach((field) => {
    const value = formData.value.config[field.name] ?? ''
    config[field.name] =
      field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD ? value : value.trim()
  })
  const auth = formData.value.auth
  if (formData.value.type === AJ_HTTP_TYPE && auth.enabled) {
    config.auth = {
      apiUrl: auth.apiUrl.trim(),
      method: auth.method.trim(),
      header: auth.header.trim(),
      body: auth.body,
      tokenPath: auth.tokenPath.trim(),
      tokenHeader: auth.tokenHeader.trim(),
      tokenPrefix: auth.tokenPrefix // 保留末尾空格，例如说「Bearer 」
    }
  }
  return JSON.stringify(config)
}

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  formLoading.value = true
  try {
    // 加载各类型的连接项定义：类型下拉、名称、排序、启用状态取自字典，这里只用其中的 fields
    typeList.value = await getDataSourceTypeList()
    if (id) {
      // 修改时，设置数据
      const data = await getDataSource(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      const savedAuth = data.config ? JSON.parse(data.config).auth : undefined
      formData.value = {
        ...data,
        config: buildFormConfig(data.type, data.config),
        auth: buildFormAuth(savedAuth || undefined)
      }
    } else if (typeOptions.value.length > 0) {
      // 新增时，默认选中字典的第一个类型（同源）
      const defaultType = typeOptions.value[0].value
      formData.value.type = defaultType
      formData.value.config = buildFormConfig(defaultType)
    }
  } finally {
    formLoading.value = false
    await nextTick()
    testPassed.value = false
  }
}

/** 测试连接中不能关闭弹窗（右上角关闭、Esc）：避免关闭后重开其他数据源时，旧的测试结果解锁保存 */
function beforeClose(done: () => void) {
  if (!testLoading.value) {
    done()
  }
}

/** 测试连接 */
async function testConnection() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  testLoading.value = true
  try {
    await testDataSourceConnection({
      type: formData.value.type,
      config: buildConfig()
    })
    testPassed.value = true
    message.success('测试成功！')
  } catch {
    testPassed.value = false
  } finally {
    testLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!testPassed.value) {
    message.error('测试结果为成功后方可保存！')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const { auth: _auth, ...form } = formData.value // 鉴权已合并进 config
    const data: AjDataSourceSaveReqVO = { ...form, config: buildConfig() }
    if (isUpdate.value) {
      await updateDataSource(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDataSource(data)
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
  formData.value = createFormData()
  testPassed.value = false
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="title"
    width="640"
    :close-on-press-escape="!testLoading"
    :before-close="beforeClose"
  >
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :disabled="testLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="数据源类型" prop="type">
        <el-select
          v-model="formData.type"
          :disabled="isUpdate || testLoading"
          placeholder="请选择数据源类型"
          class="!w-full"
          @change="handleTypeChange"
        >
          <el-option
            v-for="dict in typeOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="数据源编码" prop="code">
        <el-input
          v-model="formData.code"
          :disabled="isUpdate || testLoading"
          placeholder="唯一标识"
        />
      </el-form-item>
      <el-form-item label="数据源名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入数据源名称" />
      </el-form-item>
      <el-form-item label="数据源描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          placeholder="请输入数据源描述"
        />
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
      <el-alert
        v-if="isUpdate && hasPasswordField"
        title="已保存的密码不回显，修改时请重新输入密码，测试通过后保存；留空表示该数据源不使用密码"
        type="info"
        :closable="false"
        show-icon
        class="mb-18px"
      />
      <!-- 连接项：按所选类型的表单定义动态渲染 -->
      <el-form-item
        v-for="field in currentFields"
        :key="formData.type + ':' + field.name"
        :label="field.label"
        :prop="'config.' + field.name"
        :rules="getFieldRules(field)"
      >
        <el-select
          v-if="field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.SELECT"
          v-model="formData.config[field.name]"
          :placeholder="field.placeholder || '请选择' + field.label"
          class="!w-full"
        >
          <el-option
            v-for="option in field.options || []"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
        <el-input
          v-else-if="field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD"
          v-model="formData.config[field.name]"
          type="password"
          show-password
          autocomplete="new-password"
          :placeholder="getPasswordPlaceholder(field)"
        />
        <el-input
          v-else-if="field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.TEXTAREA"
          v-model="formData.config[field.name]"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          :placeholder="field.placeholder || '请输入' + field.label"
        />
        <el-input
          v-else
          v-model="formData.config[field.name]"
          :placeholder="field.placeholder || '请输入' + field.label"
        />
      </el-form-item>
      <!-- 第三方鉴权：只有 HTTP 数据源；先请求令牌，再写入业务请求的请求头 -->
      <template v-if="formData.type === AJ_HTTP_TYPE">
        <el-form-item label="第三方鉴权">
          <el-switch v-model="formData.auth.enabled" />
        </el-form-item>
        <template v-if="formData.auth.enabled">
          <el-alert
            title="取数前先发鉴权请求，从 JSON 响应中按令牌路径取出令牌，写入业务请求的令牌请求头。鉴权请求不替换 ${参数}；账号、密钥请写在鉴权请求头或请求体中，它们同密码一样不回显，修改时请重新输入"
            type="info"
            :closable="false"
            show-icon
            class="mb-18px"
          />
          <el-form-item label="鉴权路径" prop="auth.apiUrl" :rules="authRequiredRule('鉴权路径')">
            <el-input
              v-model="formData.auth.apiUrl"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              placeholder="请输入鉴权接口的地址"
            />
          </el-form-item>
          <el-form-item label="鉴权方式" prop="auth.method" :rules="authRequiredRule('鉴权方式')">
            <el-input v-model="formData.auth.method" placeholder="请输入请求方式，例如说 POST" />
          </el-form-item>
          <el-form-item label="鉴权请求头">
            <el-input
              v-model="formData.auth.header"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              :placeholder="getAuthSecretPlaceholder(AUTH_HEADER_PLACEHOLDER)"
            />
          </el-form-item>
          <el-form-item label="鉴权请求体">
            <el-input
              v-model="formData.auth.body"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              :placeholder="getAuthSecretPlaceholder('请输入鉴权请求体')"
            />
          </el-form-item>
          <el-form-item
            label="令牌路径"
            prop="auth.tokenPath"
            :rules="authRequiredRule('令牌路径')"
          >
            <el-input
              v-model="formData.auth.tokenPath"
              placeholder="令牌在 JSON 响应中的路径，例如说 data.token"
            />
          </el-form-item>
          <el-form-item
            label="令牌请求头"
            prop="auth.tokenHeader"
            :rules="authRequiredRule('令牌请求头')"
          >
            <el-input v-model="formData.auth.tokenHeader" placeholder="例如说 Authorization" />
          </el-form-item>
          <el-form-item label="令牌前缀">
            <el-input
              v-model="formData.auth.tokenPrefix"
              placeholder="可空，例如说「Bearer 」（含末尾空格）"
            />
          </el-form-item>
        </template>
      </template>
    </el-form>
    <template #footer>
      <el-button
        type="warning"
        :disabled="formLoading || !formData.type"
        :loading="testLoading"
        @click="testConnection"
      >
        测 试
      </el-button>
      <el-button :disabled="formLoading || testLoading" type="primary" @click="submitForm">
        确 定
      </el-button>
      <el-button :disabled="testLoading" @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
