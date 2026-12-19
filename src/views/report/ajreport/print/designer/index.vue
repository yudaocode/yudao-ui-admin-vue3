<!-- 打印模板设计器（隐藏路由 /report/aj/print/designer?id=）：Element Plus 外壳与属性面板，HiPrint 画布在宿主 iframe 里 -->
<script lang="ts" setup>
import type { AjPrintRespVO } from '@/api/report/ajreport/print'
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { DesignElementType, DesignSelection } from './designer-engine'
import type { PrintSampleData } from '../runtime/print-sample'

import { designPrint, getPrint, getPrintData, getPrintDataSet } from '@/api/report/ajreport/print'
import {
  getDataSet,
  getDataSetByCode,
  getSimpleDataSetList,
  testDataSet
} from '@/api/report/ajreport/data-set'
import { parseId, uniqueByField } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { AJ_DATA_SET_PERMISSION, AJ_PERMISSION } from '@/utils/constants'

import PropertyPanel from './modules/property-panel.vue'
import { DESIGN_ELEMENT_TYPES, PrintDesigner } from './designer-engine'
import { getConfiguredHiprintRuntime } from '../runtime/manifest'
import { validatePrintContent } from '../runtime/template-safety'
import { downloadPrintFile, parsePrintFile } from '../runtime/template-file'
import { collectPrintSampleFields, parsePrintSample } from '../runtime/print-sample'
import { collectPrintDataSetFields, PRINT_DATA_SET_ROWS_FIELD } from '../runtime/print-data-set'

/**
 * 打印模板设计器：需要模板设计权限（隐藏路由不挂权限，进入后先用宿主的 checkPermi 校验，没有权限不取详情、不加载画布）。
 * 取到模板后才创建宿主 iframe、加载运行时（部署配置，未配置时拒绝加载）。
 * 导入 JSON 只在浏览器解析并替换画布，点「保存」才入库；保存带版本号，冲突时提示刷新。
 * 可选关联一个数据集（同 Word、PDF：可选列表只有开启的，已关联但停用的保留），字段来自数据集结果样例与试查结果；
 * 试查已保存的关联走模板取数接口，未保存的新选择走数据集测试预览（沿用数据集的权限）
 */
defineOptions({ name: 'ReportAjPrintDesigner' })

const DESIGN_PERMISSION = AJ_PERMISSION.PRINT.design
/** 未保存的数据集试查走数据集测试预览：要能读取定义（查询），并能测试预览（新增或修改） */
const DATA_SET_QUERY_PERMISSION = AJ_DATA_SET_PERMISSION.QUERY
const DATA_SET_TEST_PERMISSIONS = [AJ_DATA_SET_PERMISSION.CREATE, AJ_DATA_SET_PERMISSION.UPDATE]

const route = useRoute()
const router = useRouter()
const message = useMessage()

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5]

const template = ref<AjPrintRespVO>()
const version = ref(0)
const loading = ref(false)
const ready = ref(false)
const saving = ref(false)
const dirty = ref(false)
const errorMessage = ref('')
const droppedKeys = ref<string[]>([])
const selection = ref<DesignSelection | null>(null)
const panelOptions = ref<Record<string, any>>({})
const history = ref({ canUndo: false, canRedo: false })
const zoom = ref(1)
const canvasRef = ref<HTMLElement>()
const fileRef = ref<HTMLInputElement>()
let designer: PrintDesigner | null = null

// ========== 字段 ==========

interface FieldGroup {
  key: string
  label: string
  empty: string
  fields: { label: string; value: string }[]
}
const sample = ref<PrintSampleData>({}) // 样例数据：只在本页内存，用来列出可绑定字段；不保存、不发后端
const sampleFields = computed(() => collectPrintSampleFields(sample.value))
const sampleDialogVisible = ref(false)
const sampleDraft = ref('{}')
const fieldGroupsOpen = ref<string[]>(['dataSet', 'sample'])

/** 打开样例弹窗 */
function openSampleDialog() {
  sampleDraft.value = JSON.stringify(sample.value, null, 2)
  sampleDialogVisible.value = true
}

/** 应用样例 */
function applySample() {
  try {
    sample.value = parsePrintSample(sampleDraft.value)
    sampleDialogVisible.value = false
  } catch (error: any) {
    // 不合法时提示原因，保留原来的字段
    message.error(error?.message || String(error))
  }
}

// ========== 数据集 ==========

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可选的数据集（仅开启的）
const setCode = ref('') // 当前选择的数据集编码，空为不关联
const dataSetMeta = ref<AjDataSetCodeRespVO | null>(null) // 字段、查询参数
const dataSetLoading = ref(false)
const tryVisible = ref(false)
const tryLoading = ref(false)
const tryParams = ref<{ name: string; value: string; description?: string; required?: boolean }[]>(
  []
)
const tryRows = ref<Record<string, any>[] | null>(null) // 试查结果；null 为还没试查
// 当前数据集的请求（字段与参数、试查）：切换数据集时中止，上一次还没返回的请求返回后丢弃
let dataSetAbort = new AbortController()

/** 已保存、但不在可选列表里的关联（停用或不可选）：不重新选择就保留，保存时原样带回 */
const unavailableSetCode = computed(() => {
  const saved = template.value?.setCode
  return saved && !dataSetOptions.value.some((item) => item.code === saved) ? saved : ''
})
const isSavedDataSet = computed(() => !!setCode.value && setCode.value === template.value?.setCode) // 当前选择与库里保存的关联一致：试查走模板取数接口
const dataSetTitle = computed(() =>
  dataSetMeta.value ? `${dataSetMeta.value.name}（${setCode.value}）` : setCode.value
)
const dataSetFields = computed(() =>
  setCode.value
    ? collectPrintDataSetFields(dataSetMeta.value?.sampleFields, tryRows.value)
    : collectPrintSampleFields(undefined)
)

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/**
 * 加载数据集的字段与参数：已保存的关联按模板读取（停用的也能读到），新选择按编码读取；失败时为空，不影响保存
 */
async function loadDataSetMeta() {
  dataSetAbort.abort()
  dataSetAbort = new AbortController()
  const signal = dataSetAbort.signal
  dataSetMeta.value = null
  tryRows.value = null
  // 清空选择时立即结束加载：上一次请求已中止，它的 finally 不会复位
  if (!setCode.value) {
    dataSetLoading.value = false
    return
  }
  dataSetLoading.value = true
  try {
    const result = isSavedDataSet.value
      ? await getPrintDataSet(template.value!.id!)
      : await getDataSetByCode(setCode.value)
    if (!signal.aborted) {
      dataSetMeta.value = result || null
    }
  } catch {
    // 接口错误宿主已提示
  } finally {
    if (!signal.aborted) {
      dataSetLoading.value = false
    }
  }
}

/** 数据集的显示名：可选列表里的为「名称（编码）」，不在列表里的为已停用或不可选 */
function dataSetLabel(code: string) {
  const option = dataSetOptions.value.find((item) => item.code === code)
  if (option) {
    return `${option.name}（${code}）`
  }
  return code === unavailableSetCode.value ? `${code}（已停用或不可选，保存时保留关联）` : code
}

const dataSetVisible = ref(false)
const dataSetDraft = ref('') // 弹窗里的选择：点「确定」才应用，取消不改当前关联

/** 打开数据集管理：从当前关联开始选 */
function openDataSetDialog() {
  dataSetDraft.value = setCode.value
  dataSetVisible.value = true
}

/** 应用弹窗里的选择：有变化才标记未保存、重新加载字段，并展开数据集字段；画布里已绑定的字段保持不变 */
function applyDataSet() {
  dataSetVisible.value = false
  if (dataSetDraft.value === setCode.value) {
    return
  }
  setCode.value = dataSetDraft.value || ''
  if (setCode.value && !fieldGroupsOpen.value.includes('dataSet')) {
    fieldGroupsOpen.value.push('dataSet')
  }
  markDirty()
  loadDataSetMeta()
}

/** 打开试查：参数默认值为数据集的示例值 */
function openTryDialog() {
  tryParams.value = (dataSetMeta.value?.dataSetParams || []).map((param) => ({
    name: param.name,
    value: param.sampleValue ?? '',
    description: param.description,
    required: param.required
  }))
  tryVisible.value = true
}

const tryColumns = computed(() => {
  const columns = new Set<string>()
  for (const row of (tryRows.value || []).slice(0, 20))
    Object.keys(row).forEach((key) => columns.add(key))
  return [...columns]
}) // 试查结果的列：前 20 行字段的并集

/** 试查：已保存的关联按模板取数；未保存的新选择用数据集测试预览，沿用数据集的权限 */
async function handleTry() {
  if (!setCode.value || tryLoading.value) {
    return
  }
  const values = Object.fromEntries(tryParams.value.map((param) => [param.name, param.value]))
  const signal = dataSetAbort.signal
  tryLoading.value = true
  try {
    let rows: Record<string, any>[]
    if (isSavedDataSet.value) {
      // 带上本页已知的版本号（打开或上次保存的）：模板在别处被修改后服务端拒绝，提示重新打开
      rows = await getPrintData({
        id: template.value!.id!,
        version: version.value,
        setParam: JSON.stringify({ [setCode.value]: values })
      })
    } else {
      if (!checkPermi([DATA_SET_QUERY_PERMISSION]) || !checkPermi(DATA_SET_TEST_PERMISSIONS)) {
        message.warning(
          '当前选择尚未保存：需要数据集查询及新增或修改权限才能试查，也可以先保存再试查'
        )
        return
      }
      const option = dataSetOptions.value.find((item) => item.code === setCode.value)
      const detail = option ? await getDataSet(option.id) : null
      if (!detail) {
        message.warning('数据集不存在或不可选，请重新选择')
        return
      }
      const result = await testDataSet({
        id: detail.id,
        type: detail.type,
        sourceCode: detail.sourceCode,
        query: detail.query,
        params: (detail.params || []).map((param) => ({
          ...param,
          sampleValue: values[param.name] ?? param.sampleValue
        })),
        transforms: detail.transforms || []
      })
      rows = result?.list || []
    }
    if (!signal.aborted) {
      tryRows.value = rows || []
    }
  } finally {
    tryLoading.value = false
  }
}

/** 字段分组：数据集在前；明细数组（表格）在前，其余字段按 a.b 路径 */
const fieldGroups = computed<FieldGroup[]>(() => {
  const groups: FieldGroup[] = []
  if (setCode.value) {
    groups.push({
      key: 'dataSet',
      label: `数据集：${dataSetTitle.value}`,
      empty: '数据集没有结果样例，点「试查」列出字段',
      fields: dataSetFields.value.fields.length
        ? [
            ...Object.entries(dataSetFields.value.tables).map(([path]) => ({
              label:
                path === PRINT_DATA_SET_ROWS_FIELD
                  ? `${path}（表格：数据集全部行）`
                  : `${path}（表格：全部行）`,
              value: path
            })),
            ...dataSetFields.value.fields
          ]
        : []
    })
  }
  groups.push({
    key: 'sample',
    label: '样例数据',
    empty: '样例里没有可绑定的字段，点「编辑样例 JSON」',
    fields: [
      ...Object.entries(sampleFields.value.tables).map(([path]) => ({
        label: `${path}（表格：全部行）`,
        value: path
      })),
      ...sampleFields.value.fields
    ]
  })
  return groups
})

const fieldOptions = computed(() =>
  uniqueByField(
    fieldGroups.value.flatMap((group) => group.fields),
    'value'
  ).map((field) => ({ ...field, label: `${field.label} · ${field.value}` }))
) // 属性面板的字段下拉：同一字段只列一次

/** 明细表格的列：样例优先，其次数据集（两者都是无原型对象，按路径取不会命中原型属性） */
function tableColumns(path: string): string[] | undefined {
  return sampleFields.value.tables[path] || dataSetFields.value.tables[path]
}

const columnFieldOptions = computed(() => {
  const path = selection.value?.options.field
  return (tableColumns(path) || []).map((field) => ({ label: field, value: field }))
}) // 表格列字段：选中表格绑定的明细数组的行内字段

/** 字段转画布元素 */
function fieldPayload(field: { label: string; value: string }) {
  // 情况一：明细数组，生成表格，最多带 6 列
  const setFields = tableColumns(field.value)
  if (setFields) {
    const names = setFields.slice(0, 6)
    return {
      type: 'table' as DesignElementType,
      options: {
        field: field.value,
        width: 400,
        // 没有字段样例时给一列未绑定字段的占位列（不写 field 键）
        columns: [
          names.length
            ? names.map((name) => ({
                title: name,
                field: name,
                width: Math.floor(400 / names.length)
              }))
            : [{ title: '列 1', width: 400 }]
        ]
      }
    }
  }
  // 情况二：其余字段，生成绑定字段的文本
  const title = field.label.split('（')[0]
  return { type: 'text' as DesignElementType, options: { title, field: field.value, width: 160 } }
}

/** 点击字段与拖入画布使用同一份元素类型与属性 */
function handleFieldAdd(field: { label: string; value: string }) {
  const payload = fieldPayload(field)
  handleAdd(payload.type, payload.options)
}

// ========== 画布 ==========

/** 同步面板属性与撤销、重做状态 */
function refreshState() {
  if (!designer) {
    return
  }
  panelOptions.value = designer.getPanelOptions()
  history.value = designer.historyState()
}

/** 保存期间又有修改：保存开始时复位，保存中画布变化时置上；保存成功时没有新修改才清除未保存标记 */
let editedWhileSaving = false

/** 标记未保存 */
function markDirty() {
  if (saving.value) {
    editedWhileSaving = true
  }
  dirty.value = true
}

/** 画布变化 */
function handleChange() {
  markDirty()
  refreshState()
}

/** 换模板：回收旧画布，清掉旧模板的状态 */
function resetTemplate() {
  designer?.destroy()
  designer = null
  template.value = undefined
  version.value = 0
  loading.value = false
  ready.value = false
  saving.value = false
  dirty.value = false
  editedWhileSaving = false
  errorMessage.value = ''
  droppedKeys.value = []
  selection.value = null
  panelOptions.value = {}
  history.value = { canUndo: false, canRedo: false }
  zoom.value = 1
  sample.value = {}
  sampleDialogVisible.value = false
  fieldGroupsOpen.value = ['dataSet', 'sample']
  setCode.value = ''
  dataSetMeta.value = null
  dataSetLoading.value = false
  dataSetVisible.value = false
  tryVisible.value = false
  tryLoading.value = false
  tryRows.value = null
}

/** 加载模板 */
async function loadTemplate() {
  // 校验设计权限：没有权限不取详情、不加载画布
  if (!checkPermi([DESIGN_PERMISSION])) {
    errorMessage.value = '没有打印模板设计权限，不能打开设计器'
    return
  }
  const id = parseId(route.query.id)
  if (!id) {
    errorMessage.value = '缺少模板编号'
    return
  }
  // 读取模板
  loading.value = true
  try {
    const result = await getPrint(id)
    if (!result) {
      errorMessage.value = '打印模板不存在'
      return
    }
    template.value = result
    version.value = result.version ?? 0
    // 数据集：先取可选列表，再加载已保存关联的字段与参数（不阻塞画布）
    setCode.value = result.setCode || ''
    loadDataSetOptions().then(loadDataSetMeta)
    // 校验内容后再创建画布
    const content = validatePrintContent(JSON.parse(result.content || '{}'))
    const runtime = getConfiguredHiprintRuntime()
    designer = new PrintDesigner(canvasRef.value!, runtime, {
      onSelect: (value) => {
        selection.value = value
        refreshState()
      },
      onChange: handleChange
    })
    await designer.mount(content)
    droppedKeys.value = [...designer.droppedKeys]
    ready.value = true
    refreshState()
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
  } finally {
    loading.value = false
  }
}

/** 属性面板的修改转交画布 */
function handleOption(key: string, value: any) {
  return designer?.setOption(key, value)
}

/** 修改元素位置和尺寸 */
function handleGeometry(patch: { left?: number; top?: number; width?: number; height?: number }) {
  return designer?.setGeometry(patch)
}

/** 修改表格列 */
function handleColumns(columns: any[][]) {
  return designer?.setColumns(columns)
}

/** 修改面板属性 */
function handlePanel(patch: Record<string, any>) {
  return designer?.setPanelOptions(patch)
}

/** 删除选中的元素 */
function handleDelete() {
  return designer?.deleteSelected()
}

/** 添加元素 */
function handleAdd(type: DesignElementType, options?: Record<string, any>) {
  if (!ready.value) {
    return
  }
  designer?.addElement(type, options)
}

/** 拖拽开始：写入元素类型与属性，由画布 drop 时读取 */
function handleDragStart(
  event: DragEvent,
  payload: { type: string; options?: Record<string, any> }
) {
  event.dataTransfer?.setData('application/x-aj-print-element', JSON.stringify(payload))
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
  }
}

/** 撤销 */
function handleUndo() {
  return designer?.undo()
}

/** 重做 */
function handleRedo() {
  return designer?.redo()
}

/** 缩放画布 */
function handleZoom(value: number) {
  return designer?.zoom(value)
}

// ========== 导入导出、保存 ==========

/** 导出模板 */
function handleExport() {
  if (!designer || !template.value) {
    return
  }
  try {
    downloadPrintFile(designer.getContent(), {
      code: template.value.code,
      name: template.value.name
    })
  } catch (error: any) {
    message.error(error?.message || String(error))
  }
}

/** 导入模板 */
async function handleImport(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !designer) {
    return
  }
  // 浏览器内解析与结构检查，只替换画布；点「保存」才入库
  try {
    const parsed = await parsePrintFile(file)
    droppedKeys.value = designer.replace(parsed.content)
    parsed.warnings.forEach((item) => message.warning(item))
    markDirty()
    selection.value = null
    refreshState()
    message.success('已导入到画布，点「保存」才会入库')
  } catch (error: any) {
    message.error(`导入失败：${error?.message || String(error)}`)
  }
}

/** 保存模板 */
async function handleSave() {
  // 保存中不再进入：按钮 loading 与 Ctrl+S 共用
  if (saving.value || !ready.value || !designer || !template.value) {
    return
  }
  // 取开始保存时的画布快照
  let content
  try {
    content = designer.getContent()
  } catch (error: any) {
    message.error(`模板内容不合法：${error?.message || String(error)}`)
    return
  }
  editedWhileSaving = false
  saving.value = true
  try {
    const current = template.value
    // 数据集：空串解除关联
    const savingSetCode = setCode.value || ''
    // 只保存版式和数据集关联；名称、备注在列表的编辑弹窗里改，与这里共用版本号
    version.value = await designPrint({
      id: current.id!,
      content: JSON.stringify(content),
      setCode: savingSetCode,
      version: version.value
    })
    // 记下已保存的关联，之后试查走模板取数（选项编码取自数据集列表）
    template.value = { ...current, setCode: savingSetCode || undefined }
    droppedKeys.value = []
    // 保存期间没有新修改，才清除未保存标记
    if (!editedWhileSaving) {
      dirty.value = false
      message.success('保存成功')
    } else {
      message.warning('已保存开始保存时的内容；保存期间的修改尚未保存')
    }
  } finally {
    saving.value = false
  }
}

/** 预览已保存版本 */
function openPreview() {
  if (!template.value) {
    return
  }
  if (dirty.value) {
    message.warning('预览的是已保存的版本，当前修改尚未保存')
  }
  const target = router.resolve({
    path: '/report/aj/print/viewer',
    query: { id: template.value.id }
  })
  openWindow(target.href)
}

/** 快捷键 Ctrl / Cmd + S 保存 */
function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    handleSave()
  }
}

/** 有未保存修改时，关闭或刷新页面前提示 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) {
    return
  }
  event.preventDefault()
  event.returnValue = ''
}

/** 同一标签页换模板编号时组件复用：按新编号重新加载 */
watch(
  () => route.query.id,
  () => {
    resetTemplate()
    loadTemplate()
  }
)

/** 初始化 */
onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('beforeunload', handleBeforeUnload)
  loadTemplate()
})

/** 同一标签页换模板：有未保存修改时先确认 */
onBeforeRouteUpdate(async (to, from) => {
  if (to.query.id === from.query.id || !dirty.value) {
    return true
  }
  return await message.confirm('当前模板有未保存的修改，切换后将丢失，确定切换吗？').then(
    () => true,
    () => false
  )
})

/** 卸载 */
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  designer?.destroy()
  designer = null
})
</script>

<template>
  <div class="aj-print-designer">
    <div class="aj-print-designer__toolbar">
      <div class="aj-print-designer__title">
        <Icon icon="ep:printer" class="mr-6px" />
        <span>{{ template ? `${template.name}（${template.code}）` : '打印模板设计器' }}</span>
        <el-tag v-if="template" size="small" class="ml-8px" type="info">版本 {{ version }}</el-tag>
        <el-tag v-if="dirty" size="small" class="ml-6px" type="warning">未保存</el-tag>
      </div>
      <div class="flex items-center gap-6px">
        <el-button-group>
          <el-button :disabled="!ready || !history.canUndo" title="撤销" @click="handleUndo">
            <Icon icon="ep:refresh-left" />
          </el-button>
          <el-button :disabled="!ready || !history.canRedo" title="重做" @click="handleRedo">
            <Icon icon="ep:refresh-right" />
          </el-button>
        </el-button-group>
        <el-select v-model="zoom" :disabled="!ready" class="!w-100px" @change="handleZoom">
          <el-option v-for="item in ZOOMS" :key="item" :label="`${item * 100}%`" :value="item" />
        </el-select>
        <el-button :disabled="!ready" @click="fileRef?.click()">
          <Icon icon="ep:upload" class="mr-5px" /> 导入 JSON
        </el-button>
        <input
          ref="fileRef"
          type="file"
          accept=".json,application/json"
          class="hidden"
          @change="handleImport"
        />
        <el-button :disabled="!ready" @click="handleExport">
          <Icon icon="ep:download" class="mr-5px" /> 导出 JSON
        </el-button>
        <el-button :disabled="!template" @click="openPreview">
          <Icon icon="ep:view" class="mr-5px" /> 预览（已保存版本）
        </el-button>
        <el-button type="primary" :disabled="!ready" :loading="saving" @click="handleSave">
          <Icon icon="ep:check" class="mr-5px" /> 保存
        </el-button>
      </div>
    </div>
    <el-alert
      v-if="errorMessage"
      type="error"
      :title="errorMessage"
      :closable="false"
      show-icon
      class="!rounded-0"
    />
    <el-alert
      v-if="droppedKeys.length"
      type="warning"
      :title="`以下属性不在允许清单里，未交给引擎，保存后不再保留：${droppedKeys.slice(0, 6).join('，')}${droppedKeys.length > 6 ? ` 等 ${droppedKeys.length} 项` : ''}`"
      show-icon
      class="!rounded-0"
    />
    <div class="aj-print-designer__body">
      <div class="aj-print-designer__palette">
        <div class="palette-title">元素（拖入画布或点击添加）</div>
        <div class="palette-grid">
          <div
            v-for="item in DESIGN_ELEMENT_TYPES"
            :key="item.type"
            class="palette-item"
            :class="{ 'is-disabled': !ready }"
            draggable="true"
            :data-type="item.type"
            @dragstart="(event) => handleDragStart(event, { type: item.type })"
            @click="handleAdd(item.type)"
          >
            <Icon :icon="item.icon" :size="18" />
            <span>{{ item.title }}</span>
          </div>
        </div>
        <div class="palette-title flex items-center">
          <el-button
            link
            type="primary"
            data-testid="aj-print-dataset-manage"
            :disabled="!ready"
            @click="openDataSetDialog"
          >
            <Icon icon="ep:coin" class="mr-4px" /> 数据集管理
          </el-button>
          <el-button
            link
            type="primary"
            class="ml-8px"
            data-testid="aj-print-dataset-try"
            :disabled="!ready || !setCode || dataSetLoading"
            @click="openTryDialog"
          >
            试查
          </el-button>
        </div>
        <div class="palette-empty" data-testid="aj-print-dataset-current">
          {{ setCode ? dataSetLabel(setCode) : '不关联：数据由业务传入（可选关联一个）' }}
        </div>
        <div class="palette-title">
          字段（单击或拖入画布，生成绑定的元素或明细表格）
          <el-button link type="primary" class="ml-4px" @click="openSampleDialog">
            编辑样例 JSON
          </el-button>
        </div>
        <el-collapse v-model="fieldGroupsOpen">
          <el-collapse-item
            v-for="group in fieldGroups"
            :key="group.key"
            :name="group.key"
            :title="group.label"
          >
            <div v-if="!group.fields.length" class="palette-empty">{{ group.empty }}</div>
            <div
              v-for="field in group.fields"
              :key="field.value"
              class="palette-field"
              draggable="true"
              @dragstart="(event) => handleDragStart(event, fieldPayload(field))"
              @click="handleFieldAdd(field)"
            >
              <span class="truncate">{{ field.label }}</span>
              <span class="palette-field__code truncate">{{ field.value }}</span>
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>
      <div ref="canvasRef" v-loading="loading" class="aj-print-designer__canvas"></div>
      <div class="aj-print-designer__property">
        <PropertyPanel
          v-if="ready"
          :selection="selection"
          :panel-options="panelOptions"
          :field-options="fieldOptions"
          :column-field-options="columnFieldOptions"
          @option="handleOption"
          @geometry="handleGeometry"
          @columns="handleColumns"
          @panel="handlePanel"
          @delete="handleDelete"
        />
      </div>
    </div>
    <Dialog v-model="sampleDialogVisible" title="样例 JSON" width="640px">
      <div class="aj-print-designer__sample-tip">
        对象为单份，对象数组为批量；嵌套对象按「a.b」绑定，数组字段作为表格（明细）。样例只用于列出字段，不保存、不发后端。
      </div>
      <el-input v-model="sampleDraft" type="textarea" :rows="16" />
      <template #footer>
        <el-button @click="sampleDialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="applySample">应 用</el-button>
      </template>
    </Dialog>
    <!-- 数据集管理（同 Word、PDF 的弹窗）：本版单选一个，点「确定」才应用到设计器，点「保存」才写库 -->
    <el-dialog v-model="dataSetVisible" title="数据集管理" width="640px">
      <div class="mb-8px flex items-center gap-6px text-13px">
        <span>关联：</span>
        <el-tag
          v-if="dataSetDraft"
          :type="dataSetOptions.some((item) => item.code === dataSetDraft) ? 'primary' : 'info'"
          data-testid="aj-print-dataset-draft"
        >
          {{ dataSetLabel(dataSetDraft) }}
        </el-tag>
        <span v-else class="text-12px text-[var(--el-text-color-secondary)]">
          不关联：数据由业务传入
        </span>
        <el-button
          v-if="dataSetDraft"
          link
          type="danger"
          data-testid="aj-print-dataset-unbind"
          @click="dataSetDraft = ''"
        >
          解除关联
        </el-button>
      </div>
      <el-table
        :data="dataSetOptions"
        class="w-full"
        max-height="50vh"
        data-testid="aj-print-dataset-table"
        @row-click="(row: AjDataSetRespVO) => (dataSetDraft = row.code)"
      >
        <el-table-column width="55">
          <template #default="{ row }">
            <el-radio
              v-model="dataSetDraft"
              :value="row.code"
              :aria-label="row.code"
              :data-testid="`aj-print-dataset-radio-${row.code}`"
            />
          </template>
        </el-table-column>
        <el-table-column label="数据集名称" width="140" prop="name" />
        <el-table-column prop="description" label="数据集描述" width="180" />
        <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
      </el-table>
      <template #footer>
        <el-button data-testid="aj-print-dataset-cancel" @click="dataSetVisible = false">
          取 消
        </el-button>
        <el-button type="primary" data-testid="aj-print-dataset-confirm" @click="applyDataSet">
          确定
        </el-button>
      </template>
    </el-dialog>
    <Dialog v-model="tryVisible" :title="`试查数据集：${dataSetTitle}`" width="760px">
      <div class="aj-print-designer__sample-tip">
        {{
          isSavedDataSet
            ? '按已保存的关联取数，同预览、打印。'
            : '当前选择尚未保存：用数据集的测试预览取数，需要数据集查询及新增或修改权限，参数值作为示例值。'
        }}
        结果只用于列出字段，不保存。
      </div>
      <el-form v-if="tryParams.length" label-width="110px" @submit.prevent>
        <el-form-item
          v-for="param in tryParams"
          :key="param.name"
          :label="param.name"
          :required="param.required"
        >
          <el-input v-model="param.value" :placeholder="param.description || ''" />
        </el-form-item>
      </el-form>
      <div class="mb-8px flex items-center gap-8px">
        <el-button type="primary" :loading="tryLoading" @click="handleTry">查询</el-button>
        <span v-if="tryRows" class="text-12px text-[var(--el-text-color-secondary)]">
          共 {{ tryRows.length }} 行{{ tryRows.length > 20 ? '，下表只列前 20 行' : '' }}
        </span>
      </div>
      <el-table
        v-if="tryRows && tryRows.length"
        :data="tryRows.slice(0, 20)"
        max-height="320px"
        border
      >
        <el-table-column
          v-for="column in tryColumns"
          :key="column"
          :prop="column"
          :label="column"
          min-width="120"
          show-overflow-tooltip
        />
      </el-table>
      <el-empty v-else-if="tryRows" description="查询结果为空" :image-size="60" />
    </Dialog>
  </div>
</template>

<style lang="scss" scoped>
// 整页三栏：左侧元素与字段、中间画布、右侧属性面板，各自滚动
.aj-print-designer {
  display: flex;
  height: 100vh;
  flex-direction: column;
  background: var(--el-bg-color-page);

  &__toolbar {
    display: flex;
    height: 52px;
    padding: 0 12px;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-light);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    display: flex;
    min-width: 0;
    font-size: 15px;
    font-weight: 600;
    align-items: center;
  }

  &__body {
    display: flex;
    min-height: 0;
    flex: 1;
  }

  &__palette {
    width: 230px;
    padding: 8px 12px;
    overflow: auto;
    background: var(--el-bg-color);
    border-right: 1px solid var(--el-border-color-light);
  }

  &__canvas {
    min-width: 0;
    flex: 1;
  }

  &__property {
    width: 320px;
    overflow: auto;
    background: var(--el-bg-color);
    border-left: 1px solid var(--el-border-color-light);
  }

  &__sample-tip {
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.palette-title {
  margin: 10px 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}

.palette-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

// 拖拽元素与字段行：带悬停、禁用状态
.palette-item {
  display: flex;
  padding: 6px 8px;
  font-size: 13px;
  cursor: grab;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  align-items: center;
  gap: 6px;

  &:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary);
  }

  &.is-disabled {
    pointer-events: none;
    opacity: 0.5;
  }
}

.palette-field {
  display: flex;
  padding: 3px 4px;
  font-size: 12px;
  cursor: grab;
  border-radius: 3px;
  justify-content: space-between;
  gap: 6px;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &__code {
    max-width: 50%;
    color: var(--el-text-color-secondary);
  }
}

.palette-empty {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
</style>
