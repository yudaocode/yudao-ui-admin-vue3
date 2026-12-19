<!--
 * Word 报表设计器（yudao-univer 工作台）：画布、左栏（结构化控件 / 数据集字段树 / 大纲）、右侧属性面板由资源包的 docs-workbench 入口提供，
 * 本页面是 AJ 宿主：顶部工具栏（返回、预览、保存、导入 docx、数据集管理、插入 #{} 文本、明细行）与保存合同。
 * 保存的内容与经典设计器（designer/index.vue）相同：Univer 文档快照，行内 #{数据集编码.字段}、绑定字段（SDT，bindingPath 为「数据集编码.字段」），
 * 明细行在模板元数据里，由服务端按同一份合同取数、填数（AjWordSnapshotFiller）；字段树、示例值不写进模板。浏览器不取数、不填数。
 * 地址带 designer=classic 时用同一资源包 docs 入口的经典设计器（designer/index.vue）。
 * 预览由服务端按库里保存的内容填数后返回文档快照，导出 docx、打印 PDF 同样在查看器里完成；导入 docx 只转换不保存，返回不保留元素的 warnings。
 * Word 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，Excel 报表同样如此）。
 !-->
<script lang="ts" setup>
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'
import type {
  AjWordActiveRow,
  AjWordEmptyStrategy,
  AjWordSelection
} from '../../components/univer-docs'
import type {
  AjWordWorkbenchHandle,
  UniverDocsWorkbenchRuntime
} from '../../components/univer-docs-workbench'

import { ElMessageBox } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign, importDocument } from '@/api/report/ajreport/document'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'

import { parseDocSnapshot } from '../../components/univer-docs'
import {
  AJ_WORD_WORKBENCH_HOST_OPTIONS,
  attachWordWorkbenchStyle,
  getWordWorkbenchIoCapabilities,
  loadUniverDocsWorkbench,
  summarizeContract
} from '../../components/univer-docs-workbench'

defineOptions({ name: 'AjWordWorkbenchDesigner' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 导入的处理方式

const route = useRoute()
const router = useRouter()
const message = useMessage()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const containerRef = ref<HTMLElement>()
const fileInputRef = ref<HTMLInputElement>()
const mounting = ref(false)
const errorMessage = ref('')
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 报表管理里的报表名称，显示在工具栏
const runtimeVersion = ref('')

// 工作台句柄：不放进响应式
let runtime: UniverDocsWorkbenchRuntime | null = null
let handle: AjWordWorkbenchHandle | null = null
let mountElement: HTMLElement | null = null
let mountAbort: AbortController | null = null // 进行中的挂载：开始新的挂载、离开页面时中止，晚到的挂载结果直接销毁（离开页面、重复导入）
let unmounted = false
let releaseStyle: (() => void) | null = null // 移除工作台样式；离开页面时调用

// 报表编号：详情里取，保存时带回，报表删除后同编码重建时旧设计器的保存被拒绝
let reportId: number | null = null
// 报表版本号：取自详情（还没有保存过内容时也有，可能是 0，0 是合法值），改基本信息和保存设计共用；保存必须带回做乐观锁，保存成功后更新为返回的新版本号
let wordVersion: number | null = null
// 当前挂载的文档（库里的或导入的）自带的模板元数据键：保存时不能多出宿主注入的字段树、示例数据
let baselineMetadataKeys: string[] = []

// 文档是否已按库里的内容（或新建的空文档）加载：加载失败时不允许保存，避免误保存覆盖
const loaded = ref(false)
// 已保存的数据集绑定是否还在恢复：恢复完成前保存会丢掉还没加回来的绑定，不允许保存
const restoring = ref(true)
// 正在取字段与参数的数据集数：取到之前不知道参数默认值，不允许保存
const pendingDataSets = ref(0)
const canSave = computed(
  () =>
    loaded.value &&
    !restoring.value &&
    pendingDataSets.value === 0 &&
    !saving.value &&
    !mounting.value
)
const saveTip = computed(() => {
  if (loaded.value && (restoring.value || pendingDataSets.value > 0)) {
    return '数据集加载中，稍后保存'
  }
  return '保存'
})

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可选的数据集（仅开启的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<AjDataSetRespVO[]>([])
/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
type BoundDataSet = AjDataSetCodeRespVO & { unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([])
let savedSetParam: Record<string, any> = {} // 库里保存的查询参数：不可选的数据集保存时原样带回

const ioCapabilities = ref<UniverIoCapabilities>({}) // 浏览器处理能力：随资源包清单走，未声明时只有服务端
const importVisible = ref(false)
const importMode = ref<string>(IO_MODE.SERVER)

// 光标位置与所在的表格行
const selection = ref<AjWordSelection | null>(null)
const activeRow = ref<AjWordActiveRow | null>(null)
const rowVisible = ref(false)
const rowForm = reactive({
  enabled: false,
  listKey: '',
  emptyStrategy: 'keep-blank' as AjWordEmptyStrategy,
  emptyPlaceholderText: '',
  repeatHeaderRow: true
})

const positionText = computed(() => {
  if (!selection.value) {
    return ''
  }
  if (selection.value.segmentId) {
    return '· 页眉或页脚'
  }
  if (activeRow.value) {
    return `· 表格第 ${activeRow.value.rowIndex + 1} 行`
  }
  return '· 正文'
})

const availableFields = computed(() =>
  dataSet.value
    .filter((item) => !item.unavailable)
    .flatMap((item) =>
      (item.sampleFields || []).map((field) => ({
        token: '#{' + item.code + '.' + String(field).trim() + '}'
      }))
    )
) // 行内占位符 #{数据集编码.字段}：已加入且可选的数据集的字段

const rowDataSetOptions = computed(() => {
  const codes = [...(activeRow.value?.setCodes ?? [])]
  for (const item of dataSet.value) {
    if (!codes.includes(item.code)) {
      codes.push(item.code)
    }
  }
  if (rowForm.listKey && !codes.includes(rowForm.listKey)) {
    codes.push(rowForm.listKey)
  }
  return codes
}) // 明细行可选的数据集：行内字段引用的数据集在前，其余已加入的数据集在后

/** 左栏字段树：可选的数据集及其字段（字段键由工作台加上数据集前缀） */
function treeDatasets() {
  return dataSet.value
    .filter((item) => !item.unavailable)
    .map((item) => ({ code: item.code, name: item.name, fields: item.sampleFields || [] }))
}

watch(
  () => treeDatasets(),
  (value) => handle?.setDatasets(value),
  { deep: true }
)

/** 返回：有上一页时后退，否则回到数据报表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/report/aj/document')
  }
}

/** 预览：新窗口打开查看器（服务端按库里保存的内容取数，未保存的修改不在预览里） */
function preview() {
  const routeUrl = router.resolve({
    path: getReportPagePath(AJ_REPORT_TYPE.WORD, 'viewer'),
    query: { reportCode }
  })
  openWindow(routeUrl.href)
}

/** 改用经典设计器（同一路由，带 designer=classic，整页打开以免两个文档组件同时在页面里） */
function openClassic() {
  const href = router.resolve({
    path: route.path,
    query: { ...route.query, designer: 'classic' }
  }).href
  window.location.assign(href)
}

// ========== 工作台挂载 ==========

/** 销毁当前工作台实例并移除挂载节点 */
function destroyHandle() {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjWordWorkbenchDesigner] 销毁工作台失败', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/** 挂载工作台（导入 docx 后同样重新挂载）；返回是否成功 */
async function createDoc(snapshot: Record<string, any> | null) {
  mountAbort?.abort()
  const signal = (mountAbort = new AbortController()).signal
  destroyHandle()
  selection.value = null
  activeRow.value = null
  rowVisible.value = false
  mounting.value = true
  errorMessage.value = ''
  try {
    // 1. 样式与入口脚本（首次下载，之后复用）；样式本组件只持有一份：并发挂载多挂的、离开后才挂上的立即释放
    if (!releaseStyle) {
      const release = await attachWordWorkbenchStyle()
      if (unmounted || releaseStyle) {
        release()
      } else {
        releaseStyle = release
      }
      if (unmounted) {
        return false
      }
    }
    runtime = await loadUniverDocsWorkbench()
    runtimeVersion.value = runtime.RUNTIME.version
    if (signal.aborted || unmounted || !containerRef.value) {
      return false
    }
    // 2. 挂到新的子节点上；创建失败时移除节点
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    let created: AjWordWorkbenchHandle
    try {
      created = await runtime.mountWorkbench(element, snapshot, {
        // AJ 宿主选项（features 裁剪、占位符写法、页眉页脚拖入、保存剥离、命令拦截）
        ...AJ_WORD_WORKBENCH_HOST_OPTIONS,
        datasets: treeDatasets(),
        onSelection: handleSelection,
        onBlocked: (blocked) => message.warning(blocked.reason),
        onNotice: (text) => message.warning(text)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 创建期间已离开页面或又开始了新的挂载：直接销毁
    if (signal.aborted || unmounted) {
      created.dispose()
      element.remove()
      return false
    }
    handle = created
    mountElement = element
    baselineMetadataKeys = summarizeContract(snapshot).metadataKeys
    return true
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
    console.error(error)
    return false
  } finally {
    if (!signal.aborted) {
      mounting.value = false
    }
  }
}

// ========== 加载 ==========

/** 加载已保存的设计：创建文档，再加入已引用且仍开启的数据集 */
async function design() {
  if (!reportCode) {
    message.error('缺少报表编码 reportCode')
    return
  }
  let data: AjDocumentDesignRespVO | null
  try {
    data = await getDocumentDesign(reportCode)
  } catch {
    // 请求失败时宿主已提示；不创建空文档，避免误保存覆盖
    return
  }
  // 接口按库里报表的类型返回内容：不是 Word 报表时不能当文档打开
  if (!data?.reportId || data.reportType !== AJ_REPORT_TYPE.WORD) {
    message.error('报表不存在或不是 Word 报表')
    return
  }
  reportId = data.reportId
  wordVersion = data.version ?? null
  reportName.value = data.reportName ?? ''
  // 还没有保存过内容时为空，新建一个空文档
  let snapshot: Record<string, any> | null
  try {
    snapshot = parseDocSnapshot(data.content)
  } catch {
    message.error('报表内容格式不正确，无法加载')
    return
  }
  if (!(await createDoc(snapshot))) {
    return
  }
  loaded.value = true
  savedSetParam = parseSetParam(data.setParam)
  try {
    // 可选（开启）的数据集加载字段与参数；不在可选列表或加载失败的，保留绑定、标为不可选，不加载字段。
    // 并发取、按保存的顺序加回；全部加回之前不允许保存
    const codes = data.setCodes ?? []
    const results = await Promise.all(
      codes.map((code) =>
        dataSetOptions.value.some((option) => option.code === code)
          ? fetchDataSet(code)
          : Promise.resolve(null)
      )
    )
    codes.forEach((code, index) => {
      const item = results[index]
      if (item && item.code === code) {
        pushDataSet(item)
      } else {
        addUnavailableDataSet(code)
      }
    })
  } finally {
    restoring.value = false
  }
}

/** 解析库里保存的查询参数；不是 JSON 对象时按空处理 */
function parseSetParam(setParam?: string) {
  try {
    const value = setParam ? JSON.parse(setParam) : {}
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/** 加入已登记但不可选的数据集：只有编码，不能插入新字段；保存时连同保存的查询参数原样带回 */
function addUnavailableDataSet(code: string) {
  if (dataSet.value.some((item) => item.code === code)) {
    return
  }
  dataSet.value.push({ code, name: code, type: '', unavailable: true })
}

// ========== 行内字段与明细行 ==========

/** 插入行内占位符 #{数据集.字段}（页眉页脚也可以）；左栏字段树插入的是绑定字段（SDT） */
function insertToken(token: string) {
  if (!handle || !handle.insertText(token)) {
    message.warning('请先在正文里点一下，放好光标再插入字段')
  }
}

/** 光标变化：在表格行里时可以设置明细行 */
function handleSelection(value: AjWordSelection) {
  selection.value = value
  activeRow.value = value.row
  if (!value.row) {
    rowVisible.value = false
    return
  }
  const loop = value.row.loop
  rowForm.enabled = !!loop
  rowForm.listKey = loop?.listKey || value.row.setCodes[0] || dataSet.value[0]?.code || ''
  rowForm.emptyStrategy = loop?.emptyStrategy || 'keep-blank'
  rowForm.emptyPlaceholderText = loop?.emptyPlaceholderText || ''
  rowForm.repeatHeaderRow = loop ? loop.repeatHeaderRow !== false : true
}

/** 写回当前行的明细行配置；关闭时清除 */
function applyRowLoop() {
  const row = activeRow.value
  if (!row || !handle) {
    return
  }
  if (rowForm.enabled && !rowForm.listKey) {
    message.warning('请先加入数据集，再设置明细行')
    rowForm.enabled = false
    return
  }
  const config = rowForm.enabled
    ? {
        listKey: rowForm.listKey,
        repeatHeaderRow: row.rowIndex > 0 && rowForm.repeatHeaderRow,
        emptyStrategy: rowForm.emptyStrategy,
        emptyPlaceholderText:
          rowForm.emptyStrategy === 'placeholder'
            ? rowForm.emptyPlaceholderText.trim() || undefined
            : undefined
      }
    : null
  if (!handle.setRowLoop(row.tableId, row.rowIndex, config)) {
    message.error('设置明细行失败')
    return
  }
  activeRow.value = handle.getActiveRow() ?? { ...row, loop: config }
}

// ========== 导入 docx（同经典设计器） ==========

/** 打开导入弹窗：按资源包清单决定是否提供浏览器处理，每次默认服务端 */
async function openImport() {
  ioCapabilities.value = await getWordWorkbenchIoCapabilities()
  importMode.value = IO_MODE.SERVER
  importVisible.value = true
}

/** 关闭导入弹窗并打开文件选择框 */
function chooseImportFile() {
  importVisible.value = false
  fileInputRef.value?.click()
}

/**
 * 导入 docx：按选定的方式转成文档快照（不落库），重新挂载工作台，并列出不保留的元素；用户点保存才写库。
 * 已加入的数据集保持不变，导入后左栏字段树照常可用。失败时明确提示，不换另一种方式
 */
async function uploadWord(evt: Event) {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  // 清空 input，同一个文件可以再次选择
  input.value = ''
  if (!file) {
    return
  }
  if (file.name.split('.').pop()?.toLowerCase() !== 'docx') {
    message.error('只支持上传 docx 文件')
    return
  }
  const mode = importMode.value
  importing.value = true
  try {
    let snapshot: Record<string, any> | null
    let warnings: { message: string }[]
    if (mode === IO_MODE.BROWSER) {
      // 浏览器处理用工作台入口自带的编解码，不再加载 docs 入口
      const result = await (
        await loadUniverDocsWorkbench()
      ).io.decodeDocx(new Uint8Array(await file.arrayBuffer()), file.name)
      snapshot = result.snapshot
      warnings = result.warnings
    } else {
      const result = await importDocument(AJ_REPORT_TYPE.WORD, file)
      snapshot = parseDocSnapshot(result?.content)
      warnings = result?.warnings ?? []
    }
    if (!snapshot) {
      message.error('读取 docx 文件内容失败')
      return
    }
    if (!(await createDoc(snapshot))) {
      return
    }
    const via = mode === IO_MODE.BROWSER ? '浏览器处理' : '服务端处理'
    if (warnings.length) {
      // 丢失清单逐条显示（文字节点，不按 HTML 解析）
      ElMessageBox.alert(
        h(
          'div',
          warnings.map((item) => h('div', '· ' + item.message))
        ),
        `已导入（${via}），以下元素不保留或已降级，点保存才写库`
      ).catch(() => {})
    } else {
      message.success(`已导入（${via}），点保存才写库`)
    }
  } catch (error: any) {
    // 接口错误宿主已提示；浏览器解析等本地错误在此提示，不自动改用另一种方式
    if (error instanceof Error && !(error as any).isAxiosError) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服务端处理再试' : ''
      message.error(`导入失败：${error.message}${tip}`)
    }
  } finally {
    importing.value = false
  }
}

// ========== 数据集（同经典设计器） ==========

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/** 加入弹窗里勾选的数据集 */
async function addSelectedDataSets() {
  dataSetVisible.value = false
  for (const item of dataSetSelection.value) {
    const data = await fetchDataSet(item.code)
    if (data) {
      pushDataSet(data)
    }
  }
}

/** 取数据集的字段与参数；请求期间计入 pendingDataSets（不允许保存），失败时为 null */
async function fetchDataSet(setCode: string) {
  pendingDataSets.value++
  try {
    return (await getDataSetByCode(setCode)) || null
  } catch {
    return null
  } finally {
    pendingDataSets.value--
  }
}

/** 加入取到的数据集；已加入的不重复加 */
function pushDataSet(data: AjDataSetCodeRespVO) {
  if (dataSet.value.some((item) => item.code === data.code)) {
    return
  }
  dataSet.value.push(data)
}

/** 移除已加入的数据集：先确认（同经典设计器） */
async function confirmRemoveDataSet(target: BoundDataSet) {
  try {
    await message.confirm('确定删除' + target.name + '吗？')
  } catch {
    return
  }
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

// ========== 保存 ==========

/** 保存：提交文档快照（带明细行配置），连同数据集编码、参数默认值、报表编号和版本号 */
async function save() {
  if (!reportCode || !reportId || wordVersion == null || !loaded.value || !handle || !runtime) {
    message.error('文档没有加载成功，不能保存')
    return
  }
  if (restoring.value || pendingDataSets.value > 0) {
    // 按钮已禁用；其他入口同样拦住，避免提交不完整的数据集绑定
    message.warning('数据集还在加载，加载完成后再保存')
    return
  }
  if (saving.value) {
    return
  }
  saving.value = true
  try {
    const snapshot = handle.save()
    // 字段树、示例数据是宿主注入的，不能写进模板（工作台保存时已剥离，这里再核对一次）
    const leaked = ['datasets', 'sampleData'].filter(
      (key) =>
        summarizeContract(snapshot).metadataKeys.includes(key) &&
        !baselineMetadataKeys.includes(key)
    )
    if (leaked.length) {
      message.error(`保存内容带了不属于模板的元数据（${leaked.join('、')}），已取消保存`)
      return
    }
    const setParams: Record<string, Record<string, any>> = {}
    for (const item of dataSet.value) {
      if (item.unavailable) {
        // 不可选的数据集：保存的查询参数原样带回
        if (savedSetParam[item.code] !== undefined) {
          setParams[item.code] = savedSetParam[item.code]
        }
      } else if (item.dataSetParams?.length) {
        // 同 Excel 报表：参数默认值用数据集的示例值
        setParams[item.code] = Object.fromEntries(
          item.dataSetParams.map((param) => [param.name, param.sampleValue])
        )
      }
    }
    // 版本号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖；需刷新后再改
    wordVersion = await designDocument({
      reportId,
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(snapshot),
      version: wordVersion
    })
    savedSetParam = setParams
    message.success('保存成功')
  } catch (error: any) {
    // 接口错误宿主已提示；文档未就绪等本地错误在此提示
    if (error instanceof Error && !(error as any).isAxiosError) {
      message.error(error.message)
    }
  } finally {
    saving.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return
  }
  await loadDataSetOptions()
  await design()
})

/** 离开页面：销毁工作台实例、移除挂载节点与工作台样式；还在进行的挂载完成后直接销毁 */
onBeforeUnmount(() => {
  unmounted = true
  mountAbort?.abort()
  destroyHandle()
  releaseStyle?.()
  releaseStyle = null
})
</script>

<template>
  <div
    class="box-border h-100vh w-full flex flex-col overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Word 报表的设计权限（${AJ_PERMISSION.DOCUMENT.design}），请联系管理员`"
    />
    <template v-else>
      <!-- 顶部：AJ 宿主工具栏 -->
      <div
        class="aj-word-workbench__toolbar box-border h-40px flex flex-[0_0_40px] items-center border-b border-b-[#e8eaec] border-b-solid px-6px"
      >
        <el-tooltip effect="dark" content="返回" placement="bottom-start">
          <el-button link @click="goBack">
            <Icon icon="ep:back" />
          </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" content="预览" placement="bottom-start">
          <el-button link @click="preview">
            <Icon icon="ep:view" />
          </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" :content="saveTip" placement="bottom-start">
          <el-button link :loading="saving" :disabled="!canSave" @click="save">
            <Icon icon="ep:document-checked" />
          </el-button>
        </el-tooltip>
        <el-tooltip effect="dark" content="导入docx" placement="bottom-start">
          <el-button link :loading="importing" :disabled="!loaded" @click="openImport">
            <Icon icon="ep:upload" />
          </el-button>
        </el-tooltip>
        <input ref="fileInputRef" class="hidden" type="file" accept=".docx" @change="uploadWord" />
        <el-tooltip
          effect="dark"
          content="数据集管理：字段在左栏「数据集」页签，点击或拖到正文插入绑定字段"
          placement="bottom-start"
        >
          <el-button link @click="dataSetVisible = true">
            <Icon icon="ep:coin" />
            <span class="ml-2px text-13px">数据集（{{ dataSet.length }}）</span>
          </el-button>
        </el-tooltip>
        <el-dropdown
          trigger="click"
          :disabled="!availableFields.length || !loaded"
          @command="insertToken"
        >
          <el-button link :disabled="!availableFields.length || !loaded">
            <Icon icon="ep:edit-pen" />
            <span class="ml-2px text-13px">插入 #{} 文本</span>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="item in availableFields"
                :key="item.token"
                :command="item.token"
              >
                {{ item.token }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-popover
          v-model:visible="rowVisible"
          placement="bottom-start"
          :width="300"
          trigger="click"
          :disabled="!activeRow"
        >
          <template #reference>
            <el-button link :disabled="!activeRow">
              <Icon icon="ep:list" />
              <span class="ml-2px text-13px">明细行{{ activeRow?.loop ? '（已设）' : '' }}</span>
            </el-button>
          </template>
          <el-form v-if="activeRow" :model="rowForm" label-width="70px" size="small">
            <el-form-item label="位置">
              <span class="text-12px text-[#606266]">
                表格 {{ activeRow.tableId }} · 第 {{ activeRow.rowIndex + 1 }} 行
              </span>
            </el-form-item>
            <el-form-item label="明细行">
              <el-switch v-model="rowForm.enabled" @change="applyRowLoop" />
            </el-form-item>
            <template v-if="rowForm.enabled">
              <el-form-item label="数据集">
                <el-select v-model="rowForm.listKey" class="!w-full" @change="applyRowLoop">
                  <el-option
                    v-for="code in rowDataSetOptions"
                    :key="code"
                    :label="code"
                    :value="code"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="无数据时">
                <el-select v-model="rowForm.emptyStrategy" class="!w-full" @change="applyRowLoop">
                  <el-option label="保留空行" value="keep-blank" />
                  <el-option label="删除该行" value="remove" />
                  <el-option label="显示提示" value="placeholder" />
                </el-select>
              </el-form-item>
              <el-form-item v-if="rowForm.emptyStrategy === 'placeholder'" label="提示文字">
                <el-input
                  v-model="rowForm.emptyPlaceholderText"
                  placeholder="暂无明细数据"
                  @change="applyRowLoop"
                />
              </el-form-item>
              <el-form-item label="表头">
                <el-checkbox
                  v-model="rowForm.repeatHeaderRow"
                  :disabled="activeRow.rowIndex === 0"
                  @change="applyRowLoop"
                >
                  跨页重复第一行
                </el-checkbox>
              </el-form-item>
            </template>
            <div class="text-12px leading-18px text-[#909399]">
              明细行按数据集的每行数据复制一行，只支持单层；行里不能有跨行合并的单元格
            </div>
          </el-form>
        </el-popover>
        <!-- 报表管理里的报表名称（只读）：名称在报表管理里修改 -->
        <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">{{ reportName }}</span>
        <span class="ml-6px text-12px text-[#909399]">{{ positionText }}</span>
        <span class="flex-auto"></span>
        <span v-if="runtimeVersion" class="mr-8px text-12px text-[#909399]">
          工作台 {{ runtimeVersion }}
        </span>
        <el-button link class="!text-13px" @click="openClassic">经典设计器</el-button>
      </div>

      <!-- yudao-univer docs 工作台：左栏、功能区、画布、右侧属性面板；左栏字段可拖到正文（落点由工作台处理） -->
      <div v-loading="mounting" class="relative min-h-0 flex-auto">
        <div ref="containerRef" class="wh-full"></div>
        <el-alert
          v-if="errorMessage"
          class="absolute left-16px right-16px top-16px z-10 !w-auto"
          type="error"
          show-icon
          :closable="false"
          :title="errorMessage"
        >
          <el-button link type="primary" @click="openClassic">改用经典设计器</el-button>
        </el-alert>
      </div>

      <!-- 数据集管理：已加入的数据集（字段在工作台左栏「数据集」页签），以及可加入的数据集 -->
      <el-dialog v-model="dataSetVisible" title="数据集管理" width="640px">
        <div class="mb-8px text-13px text-[#606266]">
          已加入（字段在工作台左栏「数据集」页签，点击或拖到正文插入）：
        </div>
        <div class="mb-12px flex flex-wrap gap-6px">
          <el-tag
            v-for="item in dataSet"
            :key="item.code"
            :type="item.unavailable ? 'info' : 'primary'"
            closable
            @close="confirmRemoveDataSet(item)"
          >
            {{
              item.unavailable
                ? item.code + '（已停用或不可选，保存时保留绑定）'
                : item.name + '（' + item.code + '）'
            }}
          </el-tag>
          <span v-if="!dataSet.length" class="text-12px text-[#909399]">暂无</span>
        </div>
        <el-table
          :data="dataSetOptions"
          class="w-full"
          max-height="50vh"
          @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column label="数据集名称" width="140" prop="name" />
          <el-table-column prop="description" label="数据集描述" width="180" />
          <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
        </el-table>
        <template #footer>
          <el-button @click="dataSetVisible = false">取 消</el-button>
          <el-button type="primary" @click="addSelectedDataSets">确定</el-button>
        </template>
      </el-dialog>

      <!-- 导入 docx：同经典设计器，按次选择处理方式，默认服务端；只生成可预览的文档，点保存才写库 -->
      <el-dialog v-model="importVisible" title="导入docx" width="440px">
        <el-radio-group v-model="importMode" class="flex flex-col !items-start">
          <el-radio :value="IO_MODE.SERVER">服务端处理（默认）：上传到后端，用 POI 解析</el-radio>
          <el-radio v-if="ioCapabilities.docxImport" :value="IO_MODE.BROWSER">
            浏览器处理：用 yudao-univer 在本地解析，不上传文件
          </el-radio>
        </el-radio-group>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          导入后替换当前文档内容并列出不保留的元素，点「保存」才写库；处理失败时提示错误，不会自动换另一种方式；已加入的数据集保持不变
        </div>
        <template #footer>
          <el-button @click="importVisible = false">取 消</el-button>
          <el-button type="primary" @click="chooseImportFile">选择文件</el-button>
        </template>
      </el-dialog>
    </template>
  </div>
</template>

<style scoped lang="scss">
// 工具栏的图标按钮：覆盖 el-button 链接按钮的内边距、字号、颜色
.aj-word-workbench__toolbar :deep(.el-button) {
  padding: 0 6px;
  margin-left: 0;
  font-size: 18px;
  color: #000;
}
</style>
