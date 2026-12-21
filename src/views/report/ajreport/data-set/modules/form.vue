<!-- 数据集新增和编辑表单 -->
<script lang="ts" setup>
import type {
  AjDataSetParam,
  AjDataSetRespVO,
  AjDataSetSaveReqVO,
  AjDataSetTransform
} from '@/api/report/ajreport/data-set'
import type { AjDataSourceRespVO } from '@/api/report/ajreport/data-source'
import type { AjDataSourceFamily } from '@/utils/constants'
import type { SqlParamHint } from '@/views/report/ajreport/utils'
import type { FormInstance } from 'element-plus'

import {
  createDataSet,
  getDataSet,
  testDataSet,
  updateDataSet
} from '@/api/report/ajreport/data-set'
import { getIntDictOptions } from '@/utils/dict'
import {
  AJ_CODE_PATTERN,
  AJ_DATA_SET_CACHE_TIME_MAX,
  AJ_DATA_SET_TYPE,
  AJ_DATA_SOURCE_FAMILY,
  AJ_HTTP_DATA_SOURCE_TYPES,
  AJ_MONGODB_DATA_SOURCE_TYPES,
  AJ_PAGE_PARAM_NAMES,
  AJ_QUERY_MAX_LENGTH,
  AJ_REDIS_DATA_SOURCE_TYPES,
  AJ_SAMPLE_RESULT_MAX_LENGTH,
  AJ_TRANSFORM_SCRIPT_MAX_LENGTH,
  AJ_VALIDATION_SCRIPT_MAX_LENGTH,
  CommonStatusEnum,
  DICT_TYPE
} from '@/utils/constants'
import {
  AJ_EDITOR_MODE,
  AJ_HTTP_METHOD_OPTIONS,
  AJ_LOGIN_PARAM_HINTS,
  AJ_MONGODB_QUERY_EXAMPLE,
  AJ_REDIS_QUERY_EXAMPLE
} from '@/views/report/ajreport/utils'

import { DataSourceSelect } from '../../data-source/components'
import DataSetParamTable from './param-table.vue'
import DataSetTransformList from './transform-list.vue'
import ScriptEditor from './script-editor.vue'

defineOptions({ name: 'ReportAjDataSetForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

/** 参数行：key 仅用于前端，nameLocked 表示分页参数名不可改 */
type ParamRow = AjDataSetParam & { nameLocked?: boolean }
/** 转换行：key 仅用于列表渲染，提交时去掉 */
type TransformRow = AjDataSetTransform & { key: number }
/** HTTP 数据集请求，存成 query 的 JSON 字符串 */
interface HttpConfig {
  apiUrl: string
  method: string
  header: string
  body: string
  raw?: string // 原文：query 不是标准 JSON 对象（AJ 的宽松写法）时按原文编辑、保存，不拆字段
}

const HTTP_HEADER_PLACEHOLDER = 'JSON，如 {"Content-Type":"application/json"}'
const DEFAULT_HTTP_HEADER = '{"Content-Type":"application/json;charset=UTF-8"}'

/** 创建 HTTP 请求配置的初始值 */
function createHttpConfig(): HttpConfig {
  return {
    apiUrl: '',
    method: 'GET',
    header: DEFAULT_HTTP_HEADER,
    body: ''
  }
}

/** HTTP 请求字段转成可编辑的文本：AJ 的 header、body 可能存成 JSON 对象；null、缺失时用默认值 */
function toHttpText(value: unknown, defaultValue = ''): string {
  if (value === null || value === undefined) {
    return defaultValue
  }
  return typeof value === 'string' ? value : JSON.stringify(value)
}

/** 请求方式：去空格、转大写；为空时用 GET */
function normalizeHttpMethod(value: unknown): string {
  return toHttpText(value).trim().toUpperCase() || 'GET'
}

/** 是否标准 JSON 对象的文本 */
function isJsonObjectText(text: string): boolean {
  try {
    const value = JSON.parse(text)
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  } catch {
    return false
  }
}

/**
 * 解析 HTTP 数据集的 query，拆到各字段编辑。
 * 后端同 AJ 用 fastjson 宽松解析（单引号、键不带引号等也合法），前端只认标准 JSON：
 * 解析不了或根不是对象时不拆字段，保留原文按原文编辑、保存，避免改名等操作把 query 清空。
 * 请求头字符串同理：AJ 的宽松写法、未加引号的参数占位符（如 {"X-Num":${num}}，后端先替换参数再解析）
 * 不是标准 JSON 对象时，也按原文编辑，不拆字段
 */
function parseHttpConfig(query?: string): HttpConfig {
  if (!query || !query.trim()) {
    return {
      ...createHttpConfig(),
      header: ''
    }
  }
  let config: unknown
  try {
    config = JSON.parse(query)
  } catch {
    config = undefined
  }
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    message.warning('HTTP 请求配置不是标准 JSON 对象，按原文编辑')
    return {
      ...createHttpConfig(),
      raw: query
    }
  }
  const { apiUrl, method, header, body } = config as Record<string, unknown>
  if (typeof header === 'string' && header.trim() && !isJsonObjectText(header)) {
    message.warning('HTTP 请求头不是标准 JSON 对象，按原文编辑')
    return {
      ...createHttpConfig(),
      raw: query
    }
  }
  return {
    apiUrl: toHttpText(apiUrl),
    method: normalizeHttpMethod(method),
    header: toHttpText(header),
    body: toHttpText(body)
  }
}

/** 创建表单初始数据 */
function createFormData() {
  return {
    id: undefined as number | undefined,
    code: '',
    name: '',
    description: '',
    type: AJ_DATA_SET_TYPE.SQL,
    sourceCode: '',
    query: '',
    status: CommonStatusEnum.ENABLE,
    cacheTime: 0,
    version: undefined as number | undefined,
    http: createHttpConfig()
  }
}

const dialogVisible = ref(false)
const isUpdate = ref(false) // 打开时按入口编号确定，详情未返回或加载失败时仍按编辑处理
const title = computed(
  () => `${isUpdate.value ? '编辑' : '新增'}数据集${isSql.value ? '（SQL）' : '（HTTP）'}`
)
const formLoading = ref(false)
const formData = ref(createFormData())
const formRef = ref<FormInstance>()
const activeTab = ref('params')
const params = ref<ParamRow[]>([])
const transforms = ref<TransformRow[]>([])

const isSql = computed(() => formData.value.type === AJ_DATA_SET_TYPE.SQL)
const dataSources = ref<AjDataSourceRespVO[]>([]) // 数据源精简列表，由数据源下拉加载后回传

/** 所选数据源的执行方式：jdbc、http、mongodb、redis；未选择、或不在精简列表里（如已停用）时为 undefined，只给通用说明 */
const sourceFamily = computed<AjDataSourceFamily | undefined>(() => {
  const type = dataSources.value.find((item) => item.code === formData.value.sourceCode)?.type
  if (!type) {
    return undefined
  }
  if (AJ_MONGODB_DATA_SOURCE_TYPES.includes(type)) {
    return AJ_DATA_SOURCE_FAMILY.MONGODB
  }
  if (AJ_REDIS_DATA_SOURCE_TYPES.includes(type)) {
    return AJ_DATA_SOURCE_FAMILY.REDIS
  }
  return AJ_HTTP_DATA_SOURCE_TYPES.includes(type)
    ? AJ_DATA_SOURCE_FAMILY.HTTP
    : AJ_DATA_SOURCE_FAMILY.JDBC
})

/** MongoDB、Redis 数据源的查询配置示例；其余为 undefined，按 SQL 编辑 */
const queryExample = computed(() => {
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.MONGODB) {
    return AJ_MONGODB_QUERY_EXAMPLE
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.REDIS) {
    return AJ_REDIS_QUERY_EXAMPLE
  }
  return undefined
})
const queryLabel = computed(() => (queryExample.value ? '查询配置' : '查询SQL'))

/** SQL 编辑器下方的说明：按所选数据源的执行方式；类型未知时只给通用说明，不提登录用户变量 */
const sqlEditorTip = computed(() => {
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.JDBC) {
    return (
      '输入 $ 插入参数：普通参数按值绑定；类型为 sql 的参数由校验脚本返回 SQL 片段，需脚本权限配置；' +
      "登录用户变量 ${loginUserId}、'${loginUsername}'、'${loginNickname}'、in (${loginRoleCodes}) 由服务端写入；" +
      '标识字段（如超出 JS 安全整数的 BIGINT 编号）在 SQL 里转成文本取数：MySQL 用 CAST(id AS CHAR)，' +
      'Oracle 用 CAST(id AS VARCHAR2(40))；测量、公式字段保持数据库数值'
    )
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.MONGODB) {
    return (
      'JSON 查询配置，只读 find：collection 必填，filter、projection、sort 为对象，limit 为正整数；不支持 runCommand、聚合、$where 等脚本。' +
      '参数写在引号里，整体是 "${参数}" 时按参数值的类型绑定（数字、文本、布尔及其数组），混写时按文本替换；分页时没有 sort 则按 _id 排序'
    )
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.REDIS) {
    return (
      'JSON 查询配置，只读单个 key：dataType 为 string、list、hash、set、zset，key 必填，hash 可加 field，zset 可加 reverse。' +
      'key、field 里的 ${参数} 按文本替换；每个值一行，JSON 对象取其字段，否则为 {"value": 值}，hash 行带 field，zset 行带 score'
    )
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.HTTP) {
    return (
      '输入 $ 插入参数：所选数据源经 HTTP 请求执行（如 Elasticsearch SQL），参数值按文本替换进语句，不绑定、不转义；' +
      '类型为 sql 的参数同样替换为校验脚本的返回值；不提供登录用户变量'
    )
  }
  return (
    '输入 $ 插入参数：关系型数据库数据源的普通参数按值绑定，类型为 sql 的参数由校验脚本返回 SQL 片段（需脚本权限配置）；' +
    'HTTP 类数据源（如 Elasticsearch SQL）按文本替换。选择数据源后显示对应说明'
  )
})

const DYNAMIC_SQL_TIP =
  '动态 SQL：第一行写 --#dynamic 开启；--#if 参数（--#if !参数 为没有值）、--#elseif、--#else、--#end ' +
  '按参数有没有值保留对应的 SQL，可嵌套；--#for 项 in 列表参数 join , 按列表每一项重复，循环里的 ${项} 同样按值绑定。' +
  'null、空串、空列表算没有值，0、false 算有值' // 关系型数据库数据源的动态 SQL 写法说明（后端 AjSqlTemplate）

/**
 * 关系型数据库数据源的动态 SQL 示例（后端 AjSqlTemplate）：status 有值时按状态过滤，否则没传 includeClosed 时排除已关闭；
 * minAmount 有值时按最低金额过滤，否则只取金额大于 0 的；ids（数组或逗号分隔文本）有值时按 id 列表过滤，没有值时整段不出现。
 * 只用常量比较，不用 current_date 等各库写法不同的函数
 */
const DYNAMIC_SQL_EXAMPLE = `--#dynamic
select id, status, amount, create_time from t_order
where 1 = 1
--#if status
  and status = \${status}
--#elseif !includeClosed
  and status <> 'closed'
--#end
--#if minAmount
  and amount >= \${minAmount}
--#else
  and amount > 0
--#end
--#if ids
  and id in (
  --#for item in ids join ,
    \${item}
  --#end
  )
--#end`

const MYBATIS_SQL_TIP =
  'MyBatis 标签（兼容 AJ-Report Pro 模板）：含 <if>、<where>、<trim>、<choose>、<foreach>、<bind> 或 #{参数} 时按标签展开；' +
  'test 只支持参数、字面量、比较、and/or/not 与 size()、length()、isEmpty()、trim()，不能调用其他方法或类；' +
  '#{参数} 只写参数名或 参数名.属性，原样绑定；不支持 jdbcType、typeHandler 等参数映射选项，逗号后的写法不生效；' +
  '${参数} 仍按上面的规则绑定，值都不会拼进 SQL；小于号可直接写，也可写 &lt;' // 关系型数据库数据源的 MyBatis 动态标签说明（后端 AjSqlXmlTemplate，兼容 AJ-Report Pro 模板）

const MYBATIS_SQL_EXAMPLE = `select id, status, amount from t_order
<where>
  <if test="status != null and status != ''">and status = #{status}</if>
  <if test="minAmount != null">and amount >= #{minAmount}</if>
  <if test="ids != null and ids.size() > 0">
    and id in <foreach collection="ids" item="id" open="(" separator="," close=")">#{id}</foreach>
  </if>
  <choose>
    <when test="mine == 'yes'">and owner = #{loginUsername}</when>
    <otherwise>and amount > 0</otherwise>
  </choose>
</where>` // MyBatis 动态标签示例：可选条件、空列表不过滤、登录用户变量（合成的表名、字段名）

const CACHE_TIME_TIP =
  '0 为不缓存。只对关系型数据库数据源、不含 JS/Groovy 脚本的数据集，在后台登录用户取数时生效；' +
  '按租户、登录用户与角色、参数、分页分别缓存，修改数据集或数据源后失效。测试预览、匿名分享不走缓存' // 结果缓存说明

const GENERIC_PARAM_USAGE = {
  value: '关系型数据库数据源按值绑定（?）；HTTP 类数据源（如 Elasticsearch SQL）按文本替换',
  fragment:
    '参数类型为 sql 时：关系型数据库数据源把校验脚本返回的文本作为 SQL 片段拼入，只有脚本权限能配置；HTTP 类数据源按文本替换'
} // 数据源类型未知时的参数写法说明：不按某一种执行方式下结论
const HTTP_PARAM_USAGE =
  '按文本替换进语句，不绑定、不转义；参数类型为 sql 时同样替换为校验脚本的返回值' // HTTP 类数据源的参数写法说明：所有参数（含类型为 sql 的校验脚本返回值）都按文本替换

/**
 * SQL 编辑器的参数补全：查询参数表格里的参数（含尚未写进 SQL、尚未保存的），随表格的增删改即时更新。
 * 关系型数据库：类型为 sql 的是 SQL 片段（校验脚本返回的文本拼入，需脚本权限配置），其余是值参数，再加登录用户变量；
 * HTTP 类数据源：参数都按文本替换，后端不写入登录用户变量；数据源类型未知：通用说明，不提示登录用户变量
 */
const sqlParamHints = computed<SqlParamHint[]>(() => {
  const family = sourceFamily.value
  const hints = params.value
    .filter((row) => row.name?.trim())
    .map((row): SqlParamHint => {
      const kind = row.type?.trim().toLowerCase() === 'sql' ? 'fragment' : 'value'
      return {
        name: row.name.trim(),
        kind: family === AJ_DATA_SOURCE_FAMILY.HTTP ? 'value' : kind,
        description: row.description || undefined,
        usage:
          family === AJ_DATA_SOURCE_FAMILY.HTTP
            ? HTTP_PARAM_USAGE
            : family
              ? undefined
              : GENERIC_PARAM_USAGE[kind]
      }
    })
  return family === AJ_DATA_SOURCE_FAMILY.JDBC ? [...hints, ...AJ_LOGIN_PARAM_HINTS] : hints
})

/** 请求头：标准 JSON 须是对象；不是标准 JSON 但形如 {…} 的（AJ 宽松写法、参数占位符）放行，由后端替换参数后按 AJ 解析 */
function validateHttpHeader(_rule: any, value: unknown, callback: (error?: Error) => void) {
  if (typeof value !== 'string' || !value.trim()) {
    return callback()
  }
  const text = value.trim()
  try {
    const header = JSON.parse(text)
    if (header === null || typeof header !== 'object' || Array.isArray(header)) {
      return callback(new Error('请求头必须是 JSON 对象'))
    }
    callback()
  } catch {
    if (text.startsWith('{') && text.endsWith('}')) {
      return callback()
    }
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
    { required: true, whitespace: true, message: '查询内容必填', trigger: 'blur' },
    { max: AJ_QUERY_MAX_LENGTH, message: `不超过${AJ_QUERY_MAX_LENGTH}个字符`, trigger: 'blur' }
  ],
  'http.apiUrl': [{ required: true, whitespace: true, message: '请求路径必填', trigger: 'blur' }],
  'http.raw': [
    { required: true, whitespace: true, message: '请求配置必填', trigger: 'blur' },
    { max: AJ_QUERY_MAX_LENGTH, message: `不超过${AJ_QUERY_MAX_LENGTH}个字符`, trigger: 'blur' }
  ],
  'http.header': [{ validator: validateHttpHeader, trigger: 'blur' }]
})

/** 重置表单与明细 */
function resetForm() {
  formData.value = createFormData()
  params.value = []
  transforms.value = []
  activeTab.value = 'params'
  testing.value = false
  testResultText.value = '[]'
  testResultError.value = ''
  testColumns.value = []
  testPassed.value = false
  formRef.value?.clearValidate()
}

/** 生成数据集编码：新增时可用，格式同复制数据集（前缀 + 时间戳），满足编码规则 */
async function generateCode() {
  formData.value.code = 'dataset_' + Date.now()
  await formRef.value?.validateField('code', () => undefined)
}

/** 打开弹窗：新增时指定数据集类型（sql、http）；修改时按 id 取详情 */
async function open(id?: number, dataSetType?: string) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      fillForm(await getDataSet(id))
    } finally {
      formLoading.value = false
    }
  } else {
    formData.value.type =
      dataSetType === AJ_DATA_SET_TYPE.HTTP ? AJ_DATA_SET_TYPE.HTTP : AJ_DATA_SET_TYPE.SQL
  }
  // 修改时测试结果要重新跑；填充数据触发的失效监听放到下一轮，这里再确认一次
  await nextTick()
  testPassed.value = false
}

let rowKey = 0

/** 生成参数行的 key */
function nextKey() {
  return ++rowKey
}

/** 详情回填 */
function fillForm(data: AjDataSetRespVO) {
  // HTTP 类型的 query 是请求配置 JSON，拆到 http 字段编辑
  const isHttp = data.type === AJ_DATA_SET_TYPE.HTTP
  const http = isHttp ? parseHttpConfig(data.query) : createHttpConfig()
  formData.value = {
    ...createFormData(),
    ...data,
    description: data.description ?? '',
    sourceCode: data.sourceCode ?? '',
    cacheTime: data.cacheTime ?? 0,
    query: isHttp ? '' : (data.query ?? ''),
    http
  }
  params.value = (data.params ?? []).map((item) => ({
    ...item,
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
const testResultText = ref('[]') // 测试预览的结果（JSON 文本，可编辑，保存时解析后取第一行作为结果样例）
const testResultError = ref('') // 测试预览结果的 JSON 校验错误
const testColumns = ref<string[]>([]) // 测试预览的结果列名（JDBC 元数据），查询结果为空时用来生成只含字段名的结果样例

/** HTTP 类型把请求字段合成 query 的 JSON 字符串；按原文编辑时原样提交，由后端按 AJ 宽松解析 */
function buildQuery() {
  if (isSql.value) {
    return formData.value.query
  }
  const { apiUrl, method, header, body, raw } = formData.value.http
  if (raw !== undefined) {
    return raw
  }
  return JSON.stringify({
    apiUrl: toHttpText(apiUrl).trim(),
    method: normalizeHttpMethod(method),
    header: toHttpText(header).trim(),
    body: toHttpText(body)
  })
}

const SAMPLE_RESULT_MAX_TEXT = 200
/**
 * 结果样例：只取预览结果的第一行（设计器和「数据预览」据此列出字段，后端也只保留一行）。
 * 第一行本身仍超过长度上限时（例如某个字段是很长的文本），把过长的字符串值截短，字段名全部保留。
 * 预览结果为空、但关系型数据库返回了结果列名时，保存只含字段名（值为 null）的一行，同「字段太多」的写法，设计器仍能列出字段
 */
function buildSampleResult(testResult: unknown): string {
  if (Array.isArray(testResult) && !testResult.length && testColumns.value.length) {
    return JSON.stringify([Object.fromEntries(testColumns.value.map((key) => [key, null]))])
  }
  const rows = Array.isArray(testResult) ? testResult.slice(0, 1) : testResult
  const json = JSON.stringify(rows)
  if (json === undefined || json.length <= AJ_SAMPLE_RESULT_MAX_LENGTH || !Array.isArray(rows)) {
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
  if (result.length <= AJ_SAMPLE_RESULT_MAX_LENGTH) {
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

/** 提交时去掉前端字段（nameLocked、key）和回填带来的 sort：顺序以列表为准，保存时按提交顺序重新编号 */
function buildParams(): AjDataSetParam[] {
  return params.value.map(({ nameLocked: _nameLocked, sort: _sort, ...row }) => ({
    ...row,
    name: row.name.trim(),
    validationScript: row.validationScript ?? ''
  }))
}

/** 提交的数据转换：去掉前端的 key 和回填带来的 sort */
function buildTransforms(): AjDataSetTransform[] {
  return transforms.value.map(({ key: _key, sort: _sort, ...row }) => row)
}

/** 取数相关的请求字段：测试预览、保存共用；HTTP 类型不带数据源 */
function buildQueryReq() {
  return {
    sourceCode: isSql.value ? formData.value.sourceCode : undefined,
    query: buildQuery(),
    params: buildParams(),
    transforms: buildTransforms()
  }
}

/** 影响取数结果的配置有任何修改，测试结果失效，需要重新测试预览 */
watch(
  () => JSON.stringify([formData.value.type, buildQueryReq()]),
  () => {
    testPassed.value = false
  }
)

/** 提交前和测试前的校验：基本信息、参数、转换 */
async function validateAll() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return false
  }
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
    if ((row.validationScript?.length ?? 0) > AJ_VALIDATION_SCRIPT_MAX_LENGTH) {
      activeTab.value = 'params'
      message.error(`参数 ${name} 的校验规则超过 ${AJ_VALIDATION_SCRIPT_MAX_LENGTH} 个字符`)
      return false
    }
  }
  for (const [index, row] of transforms.value.entries()) {
    if (!row.type || !row.transformScript || !row.transformScript.trim()) {
      activeTab.value = 'transform'
      message.error(`第 ${index + 1} 个数据转换还没有配置完整`)
      return false
    }
    if (row.transformScript.length > AJ_TRANSFORM_SCRIPT_MAX_LENGTH) {
      activeTab.value = 'transform'
      message.error(`第 ${index + 1} 个数据转换的内容超过 ${AJ_TRANSFORM_SCRIPT_MAX_LENGTH} 个字符`)
      return false
    }
  }
  return true
}

/** 测试预览：切到该页签时调用 */
async function runTest() {
  testPassed.value = false
  if (!(await validateAll())) {
    // 参数、转换校验失败时 validateAll 已切到对应页签；基本信息校验失败时离开测试页签
    if (activeTab.value === 'test') {
      activeTab.value = 'params'
    }
    return
  }
  testing.value = true
  try {
    const data = await testDataSet({
      id: formData.value.id, // 修改时带上编号：没有脚本权限的人在脚本未改动时也能测试
      type: formData.value.type,
      ...buildQueryReq()
    })
    testResultText.value = JSON.stringify(data.list ?? [], null, 2)
    testColumns.value = data.columns ?? []
    // 等配置失效监听跑完再标记通过，避免被同一轮更新清掉
    await nextTick()
    testPassed.value = true
  } catch {
    testResultText.value = '[]'
    testColumns.value = []
  } finally {
    testing.value = false
  }
}

/** 切到测试页签时执行测试 */
function handleTabChange(name: string | number) {
  if (name === 'test') {
    runTest()
  }
}

// ==================== 提交 ====================

/** 提交表单 */
async function submitForm() {
  if (!(await validateAll())) {
    return
  }
  if (!testPassed.value) {
    message.error('请先测试预览，测试通过后才能保存')
    return
  }
  // 测试预览的结果可以手工修改：解析成功才按对象、数组生成结果样例，避免保存成带引号的字符串
  let testResult: unknown
  try {
    testResult = JSON.parse(testResultText.value)
  } catch (error) {
    activeTab.value = 'test'
    message.error(`测试预览的结果不是合法的 JSON：${(error as Error).message}`)
    return
  }
  formLoading.value = true
  try {
    const { http: _http, ...form } = formData.value // http 已合成到 query，不单独提交
    const data: AjDataSetSaveReqVO = {
      ...form,
      ...buildQueryReq(),
      name: form.name.trim(),
      sampleResult: buildSampleResult(testResult)
    }
    if (isUpdate.value) {
      await updateDataSet(data)
      message.success('修改成功')
    } else {
      await createDataSet(data)
      message.success('新增成功')
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="80%" scroll max-height="62vh">
    <div v-loading="formLoading">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-row :gutter="10">
          <el-col v-if="isSql" :span="8">
            <el-form-item label="数据源" prop="sourceCode">
              <DataSourceSelect
                v-model="formData.sourceCode"
                class="!w-full"
                @load="dataSources = $event"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="数据集编码" prop="code">
              <el-input
                v-model="formData.code"
                :disabled="isUpdate"
                placeholder="唯一标识，创建后不可修改"
              >
                <template v-if="!isUpdate" #append>
                  <el-button @click="generateCode">生成</el-button>
                </template>
              </el-input>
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
          <el-col v-if="isSql" :span="8">
            <el-form-item label="结果缓存" prop="cacheTime">
              <el-input-number
                v-model="formData.cacheTime"
                :min="0"
                :max="AJ_DATA_SET_CACHE_TIME_MAX"
                :step="30"
                controls-position="right"
                class="!w-140px"
              />
              <span class="ml-6px text-[var(--el-text-color-secondary)]">秒</span>
              <el-tooltip placement="top" :content="CACHE_TIME_TIP">
                <Icon icon="ep:question-filled" class="ml-4px cursor-help" />
              </el-tooltip>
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
        <!-- SQL：查询语句；MongoDB、Redis 数据源是 JSON 查询配置 -->
        <el-form-item v-if="isSql" :label="queryLabel" prop="query">
          <ScriptEditor
            v-model="formData.query"
            :mode="queryExample ? AJ_EDITOR_MODE.JAVASCRIPT : AJ_EDITOR_MODE.SQL"
            height="220px"
            :param-hints="sqlParamHints"
          />
          <div class="text-12px leading-18px text-[var(--el-text-color-secondary)]">
            {{ sqlEditorTip }}
            <el-button
              v-if="queryExample"
              link
              type="primary"
              @click="formData.query = queryExample"
            >
              填入示例
            </el-button>
          </div>
          <!-- 动态 SQL 指令：只有关系型数据库（JDBC）数据源支持 -->
          <div
            v-if="sourceFamily === AJ_DATA_SOURCE_FAMILY.JDBC"
            class="text-12px leading-18px text-[var(--el-text-color-secondary)]"
          >
            {{ DYNAMIC_SQL_TIP }}
            <el-popover placement="top-start" :width="460" trigger="click">
              <template #reference>
                <el-button link type="primary">查看示例</el-button>
              </template>
              <pre class="m-0 whitespace-pre text-12px leading-18px">{{ DYNAMIC_SQL_EXAMPLE }}</pre>
            </el-popover>
          </div>
          <!-- MyBatis 动态标签（兼容 AJ-Report Pro 模板）：只有关系型数据库（JDBC）数据源支持 -->
          <div
            v-if="sourceFamily === AJ_DATA_SOURCE_FAMILY.JDBC"
            class="text-12px leading-18px text-[var(--el-text-color-secondary)]"
          >
            {{ MYBATIS_SQL_TIP }}
            <el-popover placement="top-start" :width="560" trigger="click">
              <template #reference>
                <el-button link type="primary">查看 Pro 模板示例</el-button>
              </template>
              <pre class="m-0 whitespace-pre text-12px leading-18px">{{ MYBATIS_SQL_EXAMPLE }}</pre>
            </el-popover>
          </div>
        </el-form-item>
        <!-- HTTP：query 不是标准 JSON（AJ 的宽松写法）时按原文编辑 -->
        <el-form-item v-else-if="formData.http.raw !== undefined" label="请求配置" prop="http.raw">
          <el-input v-model="formData.http.raw" type="textarea" :rows="6" />
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            AJ 的宽松 JSON 写法（如单引号、键不带引号），按原文保存，由后端按 AJ 解析
          </div>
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
            <ScriptEditor
              v-model="testResultText"
              :mode="AJ_EDITOR_MODE.JSON"
              height="360px"
              @validate="testResultError = $event.valid ? '' : $event.message!"
            />
            <div v-if="testResultError" class="mt-4px text-12px text-[var(--el-color-danger)]">
              JSON 格式错误：{{ testResultError }}
            </div>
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
