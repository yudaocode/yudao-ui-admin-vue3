<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="640">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="数据源类型" prop="type">
        <el-select
          v-model="formData.type"
          :disabled="formType === 'update'"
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
          :disabled="formType === 'update'"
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
        v-if="formType === 'update' && hasPasswordField"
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
          v-if="field.inputType === 'select'"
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
          v-else-if="field.inputType === 'password'"
          v-model="formData.config[field.name]"
          type="password"
          show-password
          autocomplete="new-password"
          :placeholder="getPasswordPlaceholder(field)"
        />
        <el-input
          v-else-if="field.inputType === 'textarea'"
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
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as DataSourceApi from '@/api/report/ajreport/datasource'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { AJ_CODE_PATTERN } from '../utils/constants'

defineOptions({ name: 'ReportAjDataSourceForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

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
}

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const testLoading = ref(false) // 测试连接的加载中
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const testPassed = ref(false) // 当前连接配置是否已测试通过（同源：测试成功后方可保存）
const createFormData = (): FormData => ({
  id: undefined,
  code: '',
  name: '',
  description: '',
  type: '',
  status: CommonStatusEnum.ENABLE,
  version: undefined,
  config: {}
})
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
const formRef = ref() // 表单 Ref
const typeList = ref<DataSourceApi.AjDataSourceTypeVO[]>([]) // 各数据源类型的连接项定义：只按 type 查 fields，不作为类型下拉的来源

/** 类型下拉：宿主字典 report_aj_data_source_type 的启用项，与列表的搜索、展示一致 */
const typeOptions = computed(() => getStrDictOptions(DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE))

/** 指定类型的连接项定义 */
const getTypeFields = (type: string) => {
  return typeList.value.find((item) => item.type === type)?.fields || []
}

/** 当前类型的连接项定义 */
const currentFields = computed(() => getTypeFields(formData.value.type))

/** 当前类型是否有口令框 */
const hasPasswordField = computed(() =>
  currentFields.value.some((field) => field.inputType === 'password')
)

/** 连接项变化后，之前的测试结果作废 */
watch(
  () => [formData.value.type, formData.value.config],
  () => {
    testPassed.value = false
  },
  { deep: true }
)

/** 按类型的字段定义生成连接项：以字段定义为准，回填已保存的值，缺少的补默认值；口令一律置空，需重新输入 */
const buildFormConfig = (type: string, savedConfig?: string) => {
  const saved: Record<string, any> = savedConfig ? JSON.parse(savedConfig) : {}
  const config: Record<string, string> = {}
  getTypeFields(type).forEach((field) => {
    const value = field.inputType === 'password' ? '' : saved[field.name]
    config[field.name] =
      value === undefined || value === null ? (field.defaultValue ?? '') : String(value)
  })
  return config
}

/** 切换类型：重置连接项为新类型的默认值 */
const handleTypeChange = (type: string) => {
  formData.value.config = buildFormConfig(type)
}

/** 口令框：同 infra 数据源，已保存的口令不回显；修改时需重新输入，留空即保存为空口令 */
const getPasswordPlaceholder = (field: DataSourceApi.AjDataSourceTypeFieldVO) => {
  return formType.value === 'update'
    ? '已保存的' + field.label + '不回显，请重新输入；留空表示无' + field.label
    : field.placeholder || '请输入' + field.label
}

/** 连接项的校验规则 */
const getFieldRules = (field: DataSourceApi.AjDataSourceTypeFieldVO) => {
  if (!field.required) return []
  return [{ required: true, message: field.label + '必填', trigger: 'blur' }]
}

/** 把连接项拼成 config 的 JSON 字符串；口令之外的文本去掉首尾空格 */
const buildConfig = () => {
  const config: Record<string, string> = {}
  currentFields.value.forEach((field) => {
    const value = formData.value.config[field.name] ?? ''
    config[field.name] = field.inputType === 'password' ? value : value.trim()
  })
  return JSON.stringify(config)
}

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  formLoading.value = true
  try {
    // 加载各类型的连接项定义：类型下拉、名称、排序、启用状态取自字典，这里只用其中的 fields
    typeList.value = await DataSourceApi.getDataSourceTypeList()
    if (id) {
      // 修改时，设置数据
      const data = await DataSourceApi.getDataSource(id)
      formData.value = { ...data, config: buildFormConfig(data.type, data.config) }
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
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 测试连接 */
const testConnection = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  testLoading.value = true
  try {
    await DataSourceApi.testDataSourceConnection({
      id: formData.value.id,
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
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  if (!formRef) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  if (!testPassed.value) {
    message.error('测试结果为成功后方可保存！')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data: DataSourceApi.AjDataSourceVO = { ...formData.value, config: buildConfig() }
    if (formType.value === 'create') {
      await DataSourceApi.createDataSource(data)
      message.success(t('common.createSuccess'))
    } else {
      await DataSourceApi.updateDataSource(data)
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
  testPassed.value = false
  formRef.value?.resetFields()
}
</script>
