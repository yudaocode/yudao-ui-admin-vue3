<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="80%" scroll max-height="62vh">
    <div v-loading="formLoading">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-row :gutter="10">
          <el-col v-if="isSql" :span="8">
            <el-form-item label="数据源" prop="sourceCode">
              <DataSourceSelect v-model="formData.sourceCode" class="!w-full" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="数据集编码" prop="code">
              <el-input
                v-model="formData.code"
                :disabled="formType === 'update'"
                placeholder="唯一标识，创建后不可修改"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="数据集名称" prop="name">
              <el-input v-model="formData.name" placeholder="请输入数据集名称" />
            </el-form-item>
          </el-col>
          <el-col :span="16">
            <el-form-item label="数据集描述" prop="description">
              <el-input v-model="formData.description" placeholder="请输入数据集描述" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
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
          </el-col>
        </el-row>
        <!-- SQL：查询语句 -->
        <el-form-item v-if="isSql" label="查询SQL" prop="query">
          <ScriptEditor v-model="formData.query" language="sql" height="220px" />
        </el-form-item>
        <!-- HTTP：请求字段，保存时合成 query 的 JSON 字符串 -->
        <template v-else>
          <el-form-item label="请求路径" prop="http.apiUrl">
            <el-input v-model="formData.http.apiUrl" placeholder="请输入请求路径">
              <template #prepend>
                <el-select v-model="formData.http.method" class="!w-110px">
                  <el-option
                    v-for="item in AJ_HTTP_METHOD_OPTIONS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item label="请求头" prop="http.header">
            <el-input v-model="formData.http.header" :placeholder="HTTP_HEADER_PLACEHOLDER" />
          </el-form-item>
          <el-form-item label="请求体" prop="http.body">
            <el-input v-model="formData.http.body" placeholder="请输入请求体" />
          </el-form-item>
        </template>
      </el-form>

      <el-tabs v-model="activeTab" type="card" @tab-change="handleTabChange">
        <!-- 查询参数 -->
        <el-tab-pane label="查询参数" name="params">
          <DataSetParamTable v-model="params" :set-code="formData.code" />
        </el-tab-pane>

        <!-- 数据转换 -->
        <el-tab-pane label="数据转换" name="transform">
          <DataSetTransformList v-model="transforms" />
        </el-tab-pane>

        <!-- 测试预览 -->
        <el-tab-pane label="测试预览" name="test" lazy>
          <div v-loading="testing">
            <JsonEditor v-model="testResult" mode="code" height="360px" />
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">保 存</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as DataSetApi from '@/api/report/ajreport/dataset'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import {
  AJ_CODE_PATTERN,
  AJ_DATA_SET_TYPE,
  AJ_HTTP_METHOD_OPTIONS,
  AJ_PAGE_PARAM_NAMES
} from '../utils/constants'
import DataSourceSelect from '../datasource/components/DataSourceSelect.vue'
import DataSetParamTable from './components/DataSetParamTable.vue'
import DataSetTransformList from './components/DataSetTransformList.vue'

defineOptions({ name: 'ReportAjDataSetForm' })

// Monaco 和 JSON 编辑器较重，异步加载，不进列表页的同步依赖
const ScriptEditor = defineAsyncComponent(() => import('./components/ScriptEditor.vue'))
const JsonEditor = defineAsyncComponent(() => import('@/components/JsonEditor/src/JsonEditor.vue'))

const message = useMessage() // 消息弹窗

/** 参数行：key 仅用于前端，nameLocked 表示分页参数名不可改 */
type ParamRow = DataSetApi.AjDataSetParamVO & { nameLocked?: boolean }
/** 转换行：key 仅用于列表渲染，提交时去掉 */
type TransformRow = DataSetApi.AjDataSetTransformVO & { key: number }
/** HTTP 数据集请求，存成 query 的 JSON 字符串 */
interface HttpConfig {
  apiUrl: string
  method: string
  header: string
  body: string
}

const HTTP_HEADER_PLACEHOLDER = 'JSON，如 {"Content-Type":"application/json"}'
const DEFAULT_HTTP_HEADER = '{"Content-Type":"application/json;charset=UTF-8"}'
const createHttpConfig = (): HttpConfig => ({
  apiUrl: '',
  method: 'GET',
  header: DEFAULT_HTTP_HEADER,
  body: ''
})
const createFormData = () => ({
  id: undefined as number | undefined,
  code: '',
  name: '',
  description: '',
  type: AJ_DATA_SET_TYPE.SQL,
  sourceCode: '',
  query: '',
  status: CommonStatusEnum.ENABLE,
  version: undefined as number | undefined,
  http: createHttpConfig()
})

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref(createFormData())
const formRef = ref() // 表单 Ref
const activeTab = ref('params')
const params = ref<ParamRow[]>([])
const transforms = ref<TransformRow[]>([])

const isSql = computed(() => formData.value.type === AJ_DATA_SET_TYPE.SQL)

const validateHttpHeader = (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (!value || !value.trim()) return callback()
  try {
    const header = JSON.parse(value)
    if (header === null || typeof header !== 'object' || Array.isArray(header)) {
      return callback(new Error('请求头必须是 JSON 对象'))
    }
    callback()
  } catch {
    callback(new Error('请求头不是合法的 JSON'))
  }
}
const formRules = reactive({
  code: [
    { required: true, message: '数据集编码必填', trigger: 'blur' },
    { max: 50, message: '不超过50个字符', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线', trigger: 'blur' }
  ],
  name: [
    { required: true, whitespace: true, message: '数据集名称必填', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  description: [{ max: 255, message: '不超过255个字符', trigger: 'blur' }],
  sourceCode: [{ required: true, message: '数据源必选', trigger: 'change' }],
  query: [
    { required: true, whitespace: true, message: '查询SQL必填', trigger: 'blur' },
    { max: 2048, message: '不超过2048个字符', trigger: 'blur' }
  ],
  'http.apiUrl': [{ required: true, whitespace: true, message: '请求路径必填', trigger: 'blur' }],
  'http.header': [{ validator: validateHttpHeader, trigger: 'blur' }]
})

/** 重置表单与明细 */
const resetForm = () => {
  formData.value = createFormData()
  params.value = []
  transforms.value = []
  activeTab.value = 'params'
  testResult.value = []
  testPassed.value = false
  formRef.value?.clearValidate()
}

/** 打开弹窗：新增时指定数据集类型（sql、http）；修改时按 id 取详情 */
const open = async (type: string, id?: number, dataSetType?: string) => {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (type === 'update' && id) {
    formLoading.value = true
    try {
      fillForm(await DataSetApi.getDataSet(id))
    } finally {
      formLoading.value = false
    }
  } else {
    formData.value.type =
      dataSetType === AJ_DATA_SET_TYPE.HTTP ? AJ_DATA_SET_TYPE.HTTP : AJ_DATA_SET_TYPE.SQL
  }
  dialogTitle.value =
    (type === 'update' ? '编辑数据集' : '新增数据集') + (isSql.value ? '（SQL）' : '（HTTP）')
  // 修改时测试结果要重新跑；填充数据触发的失效监听放到下一轮，这里再确认一次
  await nextTick()
  testPassed.value = false
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

let rowKey = 0
const nextKey = () => ++rowKey

/** 详情回填 */
const fillForm = (data: DataSetApi.AjDataSetVO) => {
  // HTTP 类型的 query 是请求配置 JSON，拆到 http 字段编辑
  const isHttp = data.type === AJ_DATA_SET_TYPE.HTTP
  let http = createHttpConfig()
  if (isHttp) {
    try {
      http = { ...http, ...JSON.parse(data.query || '{}') }
    } catch {
      message.error('HTTP 请求配置不是合法的 JSON')
    }
  }
  formData.value = {
    ...createFormData(),
    ...data,
    description: data.description ?? '',
    sourceCode: data.sourceCode ?? '',
    query: isHttp ? '' : (data.query ?? ''),
    http
  }
  // TODO @AI：这里的赋值，可以简化么？
  params.value = (data.params ?? []).map((item) => ({
    ...item,
    description: item.description ?? '',
    type: item.type ?? '',
    sampleValue: item.sampleValue ?? '',
    validationScript: item.validationScript ?? '',
    required: item.required === true,
    nameLocked: AJ_PAGE_PARAM_NAMES.includes(item.name)
  }))
  transforms.value = (data.transforms ?? []).map((item) => ({
    ...item,
    key: nextKey()
  }))
}

// ==================== 测试预览 ====================

const testing = ref(false)
const testPassed = ref(false) // 测试是否通过；配置有任何修改即失效
const testResult = ref<any>([])

/** HTTP 类型把请求字段合成 query 的 JSON 字符串 */
const buildQuery = () => {
  if (isSql.value) return formData.value.query
  const { apiUrl, method, header, body } = formData.value.http
  return JSON.stringify({ apiUrl: apiUrl.trim(), method, header: header.trim(), body })
}

// 结果样例长度上限，同后端 AjDataSetSaveReqVO.SAMPLE_RESULT_MAX_LENGTH（sample_result 是 text 列）
const SAMPLE_RESULT_MAX_LENGTH = 21845
const SAMPLE_RESULT_MAX_TEXT = 200
/**
 * 结果样例：只取预览结果的第一行（设计器和「数据预览」据此列出字段，后端也只保留一行）。
 * 第一行本身仍超过长度上限时（例如某个字段是很长的文本），把过长的字符串值截短，字段名全部保留
 */
const buildSampleResult = (): string => {
  const rows = Array.isArray(testResult.value) ? testResult.value.slice(0, 1) : testResult.value
  const json = JSON.stringify(rows)
  if (json === undefined || json.length <= SAMPLE_RESULT_MAX_LENGTH || !Array.isArray(rows)) {
    return json
  }
  const shorten = (val: any) =>
    typeof val === 'string' && val.length > SAMPLE_RESULT_MAX_TEXT
      ? val.slice(0, SAMPLE_RESULT_MAX_TEXT) + '…'
      : val
  const shortened = rows.map((row: any) =>
    row && typeof row === 'object'
      ? Object.fromEntries(Object.entries(row).map(([key, val]) => [key, shorten(val)]))
      : shorten(row)
  )
  const result = JSON.stringify(shortened)
  if (result.length <= SAMPLE_RESULT_MAX_LENGTH) {
    return result
  }
  // 字段太多：只保留字段名
  return JSON.stringify(
    shortened.map((row: any) =>
      row && typeof row === 'object'
        ? Object.fromEntries(Object.keys(row).map((key) => [key, null]))
        : null
    )
  )
}

const buildParams = (): DataSetApi.AjDataSetParamVO[] =>
  // TODO @AI：这里的赋值，可以简化么？
  params.value.map((row) => ({
    id: row.id,
    name: row.name.trim(),
    description: row.description,
    type: row.type,
    sampleValue: row.sampleValue,
    required: row.required,
    validationScript: row.validationScript ?? ''
  }))

// TODO @AI：这里的赋值，可以简化么？
const buildTransforms = (): DataSetApi.AjDataSetTransformVO[] =>
  transforms.value.map((row) => ({
    id: row.id,
    type: row.type,
    transformScript: row.transformScript
  }))

// 影响取数结果的配置有任何修改，测试结果失效，需要重新测试预览
watch(
  () =>
    JSON.stringify([
      formData.value.type,
      formData.value.sourceCode,
      buildQuery(),
      buildParams(),
      buildTransforms()
    ]),
  () => {
    testPassed.value = false
  }
)

/** 提交前和测试前的校验：基本信息、参数、转换 */
const validateAll = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return false
  const names = new Set<string>()
  for (const [index, row] of params.value.entries()) {
    const name = row.name.trim()
    if (!name) {
      activeTab.value = 'params'
      message.error(`第 ${index + 1} 个查询参数的参数名必填`)
      return false
    }
    if (names.has(name)) {
      activeTab.value = 'params'
      message.error(`查询参数名重复：${name}`)
      return false
    }
    names.add(name)
    if ((row.validationScript?.length ?? 0) > 2048) {
      activeTab.value = 'params'
      message.error(`参数 ${name} 的校验规则超过 2048 个字符`)
      return false
    }
  }
  for (const [index, row] of transforms.value.entries()) {
    if (!row.type || !row.transformScript || !row.transformScript.trim()) {
      activeTab.value = 'transform'
      message.error(`第 ${index + 1} 个数据转换还没有配置完整`)
      return false
    }
    if (row.transformScript.length > 10800) {
      activeTab.value = 'transform'
      message.error(`第 ${index + 1} 个数据转换的内容超过 10800 个字符`)
      return false
    }
  }
  return true
}

/** 测试预览：切到该页签时调用 */
const runTest = async () => {
  testPassed.value = false
  if (!(await validateAll())) {
    // 参数、转换校验失败时 validateAll 已切到对应页签；基本信息校验失败时离开测试页签
    if (activeTab.value === 'test') activeTab.value = 'params'
    return
  }
  testing.value = true
  try {
    // TODO @AI：这里的赋值，可以简化么？
    const data = await DataSetApi.testDataSet({
      type: formData.value.type,
      sourceCode: isSql.value ? formData.value.sourceCode : undefined,
      query: buildQuery(),
      params: buildParams(),
      transforms: buildTransforms()
    })
    testResult.value = data.list
    // 等配置失效监听跑完再标记通过，避免被同一轮更新清掉
    await nextTick()
    testPassed.value = true
  } catch {
    testResult.value = []
  } finally {
    testing.value = false
  }
}

const handleTabChange = (name: string | number) => {
  if (name === 'test') runTest()
}

// ==================== 提交 ====================

const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  if (!(await validateAll())) return
  if (!testPassed.value) {
    message.error('请先测试预览，测试通过后才能保存')
    return
  }
  formLoading.value = true
  try {
    const { http: _http, ...form } = formData.value // http 已合成到 query，不单独提交
    // TODO @AI：这里的赋值，可以简化么？
    const data: DataSetApi.AjDataSetVO = {
      ...form,
      name: form.name.trim(),
      sourceCode: isSql.value ? form.sourceCode : undefined,
      query: buildQuery(),
      sampleResult: buildSampleResult(),
      params: buildParams(),
      transforms: buildTransforms()
    }
    if (formType.value === 'create') {
      await DataSetApi.createDataSet(data)
      message.success('新增成功')
    } else {
      await DataSetApi.updateDataSet(data)
      message.success('修改成功')
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>
