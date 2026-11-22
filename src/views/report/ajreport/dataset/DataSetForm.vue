<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="80%" scroll max-height="62vh">
    <div v-loading="formLoading">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-row :gutter="10">
          <el-col v-if="isSql" :span="8">
            <el-form-item label="数据源" prop="sourceCode">
              <el-select
                v-model="formData.sourceCode"
                placeholder="请选择数据源"
                filterable
                class="!w-full"
              >
                <el-option
                  v-for="item in sourceOptions"
                  :key="item.code"
                  :label="`${item.name}[${item.code}]`"
                  :value="item.code"
                />
              </el-select>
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
          <el-button type="primary" plain class="mb-10px" @click="addParam">
            <Icon icon="ep:plus" class="mr-5px" /> 添加参数
          </el-button>
          <el-table :data="params" border>
            <el-table-column label="序号" type="index" align="center" width="60" />
            <el-table-column label="参数名" align="center" min-width="130">
              <template #default="{ row }">
                <el-input v-model="row.name" :disabled="row.nameLocked" maxlength="50" />
              </template>
            </el-table-column>
            <el-table-column label="描述" align="center" min-width="130">
              <template #default="{ row }">
                <el-input v-model="row.description" maxlength="100" />
              </template>
            </el-table-column>
            <el-table-column label="数据类型" align="center" min-width="110">
              <template #default="{ row }">
                <el-select
                  v-model="row.type"
                  filterable
                  allow-create
                  default-first-option
                  clearable
                >
                  <el-option
                    v-for="item in AJ_PARAM_TYPE_OPTIONS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="示例值" align="center" min-width="130">
              <template #default="{ row }">
                <el-input v-model="row.sampleValue" maxlength="1080" />
              </template>
            </el-table-column>
            <el-table-column label="是否必填" align="center" width="90">
              <template #default="{ row }">
                <el-checkbox v-model="row.required" />
              </template>
            </el-table-column>
            <el-table-column label="校验" align="center" width="190">
              <template #default="{ row }">
                <el-button
                  v-if="hasScript || row.validationScript"
                  link
                  type="primary"
                  @click="openRuleEditor(row)"
                >
                  {{ hasScript ? '校验规则' : '查看规则' }}
                </el-button>
                <el-button
                  v-if="hasScript"
                  link
                  type="warning"
                  :disabled="!row.validationScript"
                  @click="verifyRule(row, row.validationScript)"
                >
                  校验
                </el-button>
              </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="90">
              <template #default="{ $index }">
                <el-button link type="danger" @click="params.splice($index, 1)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 数据转换 -->
        <el-tab-pane label="数据转换" name="transform">
          <div class="aj-transform">
            <template v-for="(item, index) in transforms" :key="item.key">
              <div class="aj-transform__item">
                <span class="aj-transform__index">{{ index + 1 }}</span>
                <el-select
                  v-model="item.type"
                  class="!w-130px"
                  placeholder="转换类型"
                  :disabled="!canEditTransform(item)"
                  @change="handleTransformTypeChange(item)"
                >
                  <el-option
                    v-for="option in getTransformTypeOptions(item)"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <div class="aj-transform__actions">
                  <el-button
                    link
                    type="primary"
                    :disabled="!item.type"
                    @click="openTransformEditor(item)"
                  >
                    {{ canEditTransform(item) ? '编辑' : '查看' }}
                  </el-button>
                  <el-button
                    link
                    :disabled="!canMoveTransform(index, -1)"
                    @click="moveTransform(index, -1)"
                  >
                    <Icon icon="ep:arrow-left" />
                  </el-button>
                  <el-button
                    link
                    :disabled="!canMoveTransform(index, 1)"
                    @click="moveTransform(index, 1)"
                  >
                    <Icon icon="ep:arrow-right" />
                  </el-button>
                  <el-button
                    link
                    type="danger"
                    :disabled="!canEditTransform(item)"
                    @click="transforms.splice(index, 1)"
                  >
                    <Icon icon="ep:delete" />
                  </el-button>
                </div>
              </div>
              <Icon icon="ep:right" class="aj-transform__arrow" />
            </template>
            <el-button type="success" plain @click="addTransform">
              <Icon icon="ep:plus" class="mr-5px" /> 新增转换
            </el-button>
          </div>
          <div v-if="!hasScript" class="aj-tip">
            没有脚本权限（report:aj-data-set:script）：JS、Java 脚本只能查看，不能新增、修改、删除。
          </div>
        </el-tab-pane>

        <!-- 测试预览 -->
        <el-tab-pane label="测试预览" name="test" lazy>
          <div v-loading="testing" class="aj-test">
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

  <!-- 参数的 JS 校验规则 -->
  <el-dialog
    v-model="ruleDialogVisible"
    :title="hasScript ? '自定义高级规则' : '自定义高级规则（只读）'"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ScriptEditor
      v-model="ruleScript"
      language="javascript"
      height="360px"
      :readonly="!hasScript"
    />
    <template #footer>
      <el-button v-if="hasScript" type="warning" @click="verifyRule(ruleRow!, ruleScript)">
        测试
      </el-button>
      <el-button v-if="hasScript" type="primary" @click="confirmRule">保 存</el-button>
      <el-button @click="ruleDialogVisible = false">{{ hasScript ? '取 消' : '关 闭' }}</el-button>
    </template>
  </el-dialog>

  <!-- 数据转换：JS / Java 脚本 -->
  <el-dialog
    v-model="scriptDialogVisible"
    :title="scriptDialogTitle"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ScriptEditor
      v-model="scriptEditorValue"
      :language="scriptEditorLanguage"
      height="420px"
      :readonly="!hasScript"
    />
    <template #footer>
      <el-button v-if="hasScript" type="primary" @click="confirmScript">保 存</el-button>
      <el-button @click="scriptDialogVisible = false">{{
        hasScript ? '取 消' : '关 闭'
      }}</el-button>
    </template>
  </el-dialog>

  <!-- 数据转换：字典翻译，{字段: {键: 显示值}} -->
  <el-dialog
    v-model="dictDialogVisible"
    title="字典翻译"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <div v-for="(field, fieldIndex) in dictRows" :key="fieldIndex" class="aj-dict">
      <div class="aj-dict__title">
        <label>字段名：</label>
        <el-input v-model="field.name" class="!w-260px" placeholder="结果集中的字段名" />
        <el-button type="danger" plain class="ml-10px" @click="dictRows.splice(fieldIndex, 1)">
          <Icon icon="ep:delete" />
        </el-button>
      </div>
      <el-table :data="field.children" border>
        <el-table-column label="键" min-width="160">
          <template #default="{ row }">
            <el-input v-model="row.name" />
          </template>
        </el-table-column>
        <el-table-column label="显示值" min-width="160">
          <template #default="{ row }">
            <el-input v-model="row.value" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" align="center">
          <template #default="{ $index }">
            <el-button
              link
              type="success"
              @click="field.children.splice($index + 1, 0, newDictItem())"
            >
              <Icon icon="ep:plus" />
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="field.children.length <= 1"
              @click="field.children.splice($index, 1)"
            >
              <Icon icon="ep:delete" />
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <el-button type="success" plain @click="dictRows.push(newDictField())">
      <Icon icon="ep:plus" class="mr-5px" /> 新增字段
    </el-button>
    <template #footer>
      <el-button type="primary" @click="confirmDict">保 存</el-button>
      <el-button @click="dictDialogVisible = false">取 消</el-button>
    </template>
  </el-dialog>
</template>
<script lang="ts" setup>
import * as DataSetApi from '@/api/report/ajreport/dataset'
import * as DataSourceApi from '@/api/report/ajreport/datasource'
import { checkPermi } from '@/utils/permission'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import {
  AJ_CODE_PATTERN,
  AJ_DATA_SET_TYPE,
  AJ_GROOVY_TRANSFORM_TEMPLATE,
  AJ_HTTP_METHOD_OPTIONS,
  AJ_JS_TRANSFORM_TEMPLATE,
  AJ_PAGE_PARAM_NAMES,
  AJ_PARAM_TYPE_OPTIONS,
  AJ_PERMISSION,
  AJ_SCRIPT_TRANSFORM_TYPES,
  AJ_TRANSFORM_TYPE,
  AJ_VALIDATION_RULE_TEMPLATE
} from '../utils/constants'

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
const sourceOptions = ref<DataSourceApi.AjDataSourceVO[]>([]) // 数据源下拉（仅开启项）

const isSql = computed(() => formData.value.type === AJ_DATA_SET_TYPE.SQL)
/** 有脚本权限才能新增、修改 JS 校验规则和 JS/Groovy 转换 */
const hasScript = computed(() => checkPermi([AJ_PERMISSION.DATA_SET_SCRIPT]))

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
  // 加载数据源下拉（仅开启项）；已绑定的数据源被关闭时，下拉框直接显示其编码
  sourceOptions.value = await DataSourceApi.getSimpleDataSourceList()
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

// ==================== 查询参数 ====================

const addParam = () => {
  params.value.push({
    name: '',
    description: '',
    type: '',
    sampleValue: '',
    required: true,
    validationScript: '' // 默认空串，没有脚本权限的用户也能保存纯参数
  })
}

// ---- JS 校验规则 ----
const ruleDialogVisible = ref(false)
const ruleScript = ref('')
const ruleRow = ref<ParamRow>()

const openRuleEditor = (row: ParamRow) => {
  ruleRow.value = row
  // 只读用户看到的就是库里的内容；可编辑时空规则给出初始模板（同源）
  ruleScript.value = row.validationScript || (hasScript.value ? AJ_VALIDATION_RULE_TEMPLATE : '')
  ruleDialogVisible.value = true
}

const confirmRule = () => {
  if (ruleRow.value) {
    // 没改动的初始模板等价于不校验，存空串，避免每个参数都被当成带脚本
    ruleRow.value.validationScript =
      ruleScript.value.trim() === AJ_VALIDATION_RULE_TEMPLATE ? '' : ruleScript.value
  }
  ruleDialogVisible.value = false
}

/** 校验：用示例值跑一遍 JS 规则（需要脚本权限） */
const verifyRule = async (row: ParamRow, validationScript: string | undefined) => {
  if (!validationScript || !validationScript.trim()) {
    message.warning('请先填写校验规则')
    return
  }
  const result = await DataSetApi.verifyDataSetParam({
    sampleValue: row.sampleValue,
    validationScript
  })
  if (result) {
    message.success('返回结果：' + result)
  } else {
    message.warning('当前示例值校验不通过')
  }
}

// ==================== 数据转换 ====================

const isScriptTransform = (item: DataSetApi.AjDataSetTransformVO) =>
  AJ_SCRIPT_TRANSFORM_TYPES.includes(item.type)

/** 没有脚本权限时，已有的脚本转换不能改类型、改内容、删除 */
const canEditTransform = (item: TransformRow) => hasScript.value || !isScriptTransform(item)

/** 没有脚本权限时不提供脚本类型；已有的脚本转换保留自己的类型以便显示 */
const getTransformTypeOptions = (item: TransformRow) =>
  getStrDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE).filter(
    (option) =>
      hasScript.value ||
      !AJ_SCRIPT_TRANSFORM_TYPES.includes(option.value) ||
      option.value === item.type
  )

const addTransform = () => {
  transforms.value.push({ key: nextKey(), type: '', transformScript: '' })
}

/** 切换类型：换成该类型的初始内容 */
const handleTransformTypeChange = (item: TransformRow) => {
  switch (item.type) {
    case AJ_TRANSFORM_TYPE.JS:
      item.transformScript = AJ_JS_TRANSFORM_TEMPLATE
      break
    case AJ_TRANSFORM_TYPE.GROOVY:
      item.transformScript = AJ_GROOVY_TRANSFORM_TEMPLATE
      break
    default:
      item.transformScript = ''
  }
}

/** 排序：没有脚本权限时不移动脚本转换，避免脚本顺序与库里不一致 */
const canMoveTransform = (index: number, offset: number) => {
  const target = index + offset
  if (target < 0 || target >= transforms.value.length) return false
  if (hasScript.value) return true
  return !isScriptTransform(transforms.value[index]) && !isScriptTransform(transforms.value[target])
}
const moveTransform = (index: number, offset: number) => {
  const list = transforms.value
  const [item] = list.splice(index, 1)
  list.splice(index + offset, 0, item)
}

const openTransformEditor = (item: TransformRow) => {
  editingTransform.value = item
  if (isScriptTransform(item)) {
    scriptEditorValue.value =
      item.transformScript ||
      (item.type === AJ_TRANSFORM_TYPE.JS
        ? AJ_JS_TRANSFORM_TEMPLATE
        : AJ_GROOVY_TRANSFORM_TEMPLATE)
    scriptDialogVisible.value = true
  } else if (item.type === AJ_TRANSFORM_TYPE.DICT) {
    dictRows.value = parseDict(item.transformScript)
    dictDialogVisible.value = true
  }
}
const editingTransform = ref<TransformRow>()

// ---- JS / Groovy 脚本 ----
const scriptDialogVisible = ref(false)
const scriptEditorValue = ref('')
const scriptEditorLanguage = computed(() =>
  editingTransform.value?.type === AJ_TRANSFORM_TYPE.GROOVY ? 'java' : 'javascript'
)
const scriptDialogTitle = computed(() =>
  editingTransform.value?.type === AJ_TRANSFORM_TYPE.GROOVY ? 'Java 脚本' : 'JS 脚本'
)
const confirmScript = () => {
  if (editingTransform.value) editingTransform.value.transformScript = scriptEditorValue.value
  scriptDialogVisible.value = false
}

// ---- 字典翻译：{字段: {键: 显示值}} ----
interface DictItem {
  name: string
  value: string
}
interface DictField {
  name: string
  children: DictItem[]
}
const dictDialogVisible = ref(false)
const dictRows = ref<DictField[]>([])
const newDictItem = (): DictItem => ({ name: '', value: '' })
const newDictField = (): DictField => ({ name: '', children: [newDictItem()] })

const parseDict = (dictConfig: string | undefined): DictField[] => {
  if (!dictConfig) return [newDictField()]
  try {
    const obj = JSON.parse(dictConfig) as Record<string, Record<string, any>>
    const fields = Object.keys(obj).map((name) => ({
      name,
      children: Object.keys(obj[name] ?? {}).map((key) => ({
        name: key,
        value: String(obj[name][key] ?? '')
      }))
    }))
    return fields.length ? fields : [newDictField()]
  } catch {
    message.error('字典配置不是合法的 JSON，已按空配置打开')
    return [newDictField()]
  }
}

const confirmDict = () => {
  const result: Record<string, Record<string, string>> = {}
  for (const field of dictRows.value) {
    const name = field.name.trim()
    if (!name) continue
    if (name in result) {
      message.error(`字段名重复：${name}`)
      return
    }
    result[name] = {}
    for (const item of field.children) {
      if (item.name === '' && item.value === '') continue
      result[name][item.name] = item.value
    }
  }
  if (!Object.keys(result).length) {
    message.error('请至少配置一个字段')
    return
  }
  if (editingTransform.value) editingTransform.value.transformScript = JSON.stringify(result)
  dictDialogVisible.value = false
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
      row && typeof row === 'object' ? Object.fromEntries(Object.keys(row).map((key) => [key, null])) : null
    )
  )
}

const buildParams = (): DataSetApi.AjDataSetParamVO[] =>
  params.value.map((row) => ({
    id: row.id,
    name: row.name.trim(),
    description: row.description,
    type: row.type,
    sampleValue: row.sampleValue,
    required: row.required,
    validationScript: row.validationScript ?? ''
  }))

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
    activeTab.value = 'params'
    return
  }
  testing.value = true
  try {
    const data = await DataSetApi.testDataSet({
      type: formData.value.type,
      sourceCode: isSql.value ? formData.value.sourceCode : undefined,
      query: buildQuery(),
      params: buildParams(),
      transforms: buildTransforms()
    })
    testResult.value = data.data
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
<style lang="scss" scoped>
.aj-transform {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 0;
  align-items: center;
  padding: 12px;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;

  &__item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
    padding: 8px 12px;
    background: var(--el-color-primary-light-9);
    border: 1px solid var(--el-color-primary-light-7);
    border-radius: 4px;
  }

  &__index {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  &__actions {
    display: flex;
    align-items: center;
  }

  &__arrow {
    margin: 0 8px;
    color: var(--el-text-color-secondary);
  }
}

.aj-tip {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.aj-dict {
  margin-bottom: 16px;

  &__title {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
  }
}
</style>
