<!-- Word 报表设计器（yudao-univer 接入 Y5，布局同 Excel 报表设计器） -->
<!--
 * 文档引擎是 Univer docs + yudao-univer 的 docs 增强插件，本页面只通过 UniverDoc 暴露的方法操作文档；
 * 报表内容是 Univer 文档快照（IDocumentData），单值字段写成行内 #{数据集编码.字段}，明细行配置在快照的模板元数据里，
 * 由服务端按同一份合同取数、填数（AjWordSnapshotFiller）。浏览器不取数、不填数。
 * 默认用通用资源包 docs-workbench 入口的 yudao-univer 工作台（workbench-designer.vue）；地址带 designer=classic 时用本页面
 * （经典设计器，同一资源包的经典入口），两者保存的内容相同。
 * 预览由服务端按库里保存的内容填数后返回文档快照，导出 docx、打印 PDF 同样在查看器里完成；导入 docx 只转换不保存，返回不保留元素的 warnings。
 * Word 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，Excel 报表同样如此）。
 !-->
<script lang="ts" setup>
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { UniverIoCapabilities } from '../../excel/components/univer-runtime'
import type {
  AjWordActiveRow,
  AjWordEmptyStrategy,
  AjWordSelection
} from '../components/univer-docs'

import { ElMessageBox } from 'element-plus'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign, importDocument } from '@/api/report/ajreport/document'
import { getUniverIoCapabilities } from '../../excel/components/univer-runtime'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'
import { UniverDoc } from '../components'
import { loadUniverDocsRuntime, parseDocSnapshot } from '../components/univer-docs'

const WorkbenchDesigner = defineAsyncComponent(() => import('./modules/workbench-designer.vue'))

defineOptions({ name: 'AjWordDesigner' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 导入导出的处理方式

const route = useRoute()
const router = useRouter()
const message = useMessage()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

/** 用哪个设计器（打开时决定，切换时整页重新打开）：地址带 designer=classic 时用经典设计器，否则用工作台 */
const designerMode: 'workbench' | 'classic' =
  route.query.designer === 'classic' ? 'classic' : 'workbench'

const docRef = ref<InstanceType<typeof UniverDoc>>()
const fileInputRef = ref<HTMLInputElement>()
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 报表管理里的报表名称，显示在工具栏
const activeTab = ref('first') // 右侧面板当前的页签：first 基础配置、row 行设置
// 报表编号：详情里取（还没保存过内容时也有），保存时带回，报表删除后同编码重建时旧设计器的保存被拒绝
let reportId: number | null = null
// 报表版本号：取自详情（还没有保存过内容时也有，可能是 0，0 是合法值），改基本信息和保存设计共用；保存必须带回做乐观锁，保存成功后更新为返回的新版本号
let wordVersion: number | null = null
// 文档是否已按库里的内容（或新建的空文档）加载：加载失败时不允许保存，避免误保存覆盖
const loaded = ref(false)
// 已保存的数据集绑定是否还在恢复：恢复完成前保存会丢掉还没加回来的绑定，不允许保存
const restoring = ref(true)
// 正在取字段与参数的数据集数：取到之前不知道参数默认值，不允许保存
const pendingDataSets = ref(0)
const canSave = computed(
  () => loaded.value && !restoring.value && pendingDataSets.value === 0 && !saving.value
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
const dataSet = ref<BoundDataSet[]>([]) // 已加入的数据集，含字段与参数
let savedSetParam: Record<string, any> = {} // 库里保存的查询参数：不可选的数据集保存时原样带回
const activeNames = ref<string[]>([])
let draggingToken: string | null = null // 当前正在拖拽的字段占位符；拖拽结束后清空

const ioCapabilities = ref<UniverIoCapabilities>({}) // 浏览器处理能力：随资源包清单走，未声明时只有服务端
const importVisible = ref(false)
const importMode = ref<string>(IO_MODE.SERVER)

// 光标位置与所在的表格行
const selection = ref<AjWordSelection | null>(null)
const activeRow = ref<AjWordActiveRow | null>(null)
const rowForm = reactive({
  enabled: false,
  listKey: '',
  emptyStrategy: 'keep-blank' as AjWordEmptyStrategy,
  emptyPlaceholderText: '',
  repeatHeaderRow: true
})

const positionText = computed(() => {
  if (!selection.value) {
    return '未选中'
  }
  if (selection.value.segmentId) {
    return '页眉或页脚'
  }
  if (activeRow.value) {
    return `表格第 ${activeRow.value.rowIndex + 1} 行`
  }
  return '正文'
})

/** 行设置里可选的数据集：行内字段引用的数据集在前，其余已加入的数据集在后 */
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
})

/** 字段占位符：#{数据集编码.字段} */
const fieldToken = (setCode: string, field: string) =>
  '#{' + setCode + '.' + String(field).trim() + '}'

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

/** 初始化文档（导入 docx 后同样）；返回是否创建成功 */
async function createDoc(snapshot: Record<string, any> | null) {
  selection.value = null
  activeRow.value = null
  activeTab.value = 'first'
  try {
    await docRef.value!.create(snapshot, { mode: 'edit' })
    return true
  } catch (error) {
    // 加载失败时 UniverDoc 已在组件内给出提示
    console.error(error)
    return false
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
  activeNames.value = [...activeNames.value, code]
}

// ========== 字段插入 ==========

/** 双击字段：插到光标处 */
function insertField(setCode: string, field: string) {
  if (!docRef.value?.isReady()) {
    return
  }
  if (!docRef.value.insertText(fieldToken(setCode, field))) {
    message.warning('请先在正文里点一下，放好光标再插入字段')
  }
}

/** 开始拖拽字段：记下要插入的占位符 */
function onFieldDragStart(setCode: string, field: string, evt: DragEvent) {
  draggingToken = fieldToken(setCode, field)
  // 只放自定义类型：文档画布不认它，不会自己再插一次文字
  evt.dataTransfer?.setData('application/x-aj-word-field', draggingToken)
  if (evt.dataTransfer) {
    evt.dataTransfer.effectAllowed = 'copy'
  }
}

/** 结束拖拽：drop 先于 dragend，此时落点已处理完 */
function onFieldDragEnd() {
  draggingToken = null
}

/** 拖拽经过文档：只接受本页拖出的字段 */
function onDocDragOver(evt: DragEvent) {
  if (!draggingToken) {
    return
  }
  evt.preventDefault()
  if (evt.dataTransfer) {
    evt.dataTransfer.dropEffect = 'copy'
  }
}

/** 字段拖到文档上：插到光标处 */
function onDocDrop(evt: DragEvent) {
  if (!draggingToken) {
    return
  }
  evt.preventDefault()
  evt.stopPropagation()
  const token = draggingToken
  draggingToken = null
  if (!docRef.value?.isReady() || !docRef.value.insertText(token)) {
    message.warning('请先在正文里点一下，放好光标再拖入字段')
  }
}

// ========== 行设置 ==========

/** 光标变化：在表格行里时显示行设置 */
function handleSelection(value: AjWordSelection) {
  selection.value = value
  activeRow.value = value.row
  if (!value.row) {
    if (activeTab.value === 'row') {
      activeTab.value = 'first'
    }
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
  if (!row || !docRef.value?.isReady()) {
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
  if (!docRef.value.setRowLoop(row.tableId, row.rowIndex, config)) {
    message.error('设置明细行失败')
    return
  }
  activeRow.value = docRef.value.getActiveRow() ?? { ...row, loop: config }
}

// ========== 导入 docx ==========

/** 打开导入弹窗：按资源包清单决定是否提供浏览器处理，每次默认服务端 */
async function openImport() {
  ioCapabilities.value = await getUniverIoCapabilities('docs')
  importMode.value = IO_MODE.SERVER
  importVisible.value = true
}

/** 关闭导入弹窗并打开文件选择框 */
function chooseImportFile() {
  importVisible.value = false
  fileInputRef.value?.click()
}

/**
 * 导入 docx：按选定的方式转成文档快照（不落库），载入替换当前内容，并列出不保留的元素；用户点保存才写库。
 * 已加入的数据集保持不变。失败时明确提示，不换另一种方式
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
      const runtime = await loadUniverDocsRuntime()
      const result = await runtime.io.decodeDocx(
        new Uint8Array(await file.arrayBuffer()),
        file.name
      )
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

// ========== 数据集 ==========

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
    await addDataSet(item.code)
  }
}

/**
 * 按数据集编码取字段与参数并加入；已加入的不重复加
 *
 * @return 是否已加入（含之前已加入）；取不到数据集时为 false
 */
async function addDataSet(setCode: string) {
  const data = await fetchDataSet(setCode)
  if (!data) {
    return false
  }
  pushDataSet(data)
  return true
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
  activeNames.value = [...activeNames.value, data.code]
}

/** 移除已加入的数据集 */
function removeDataSet(target: AjDataSetCodeRespVO) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

// ========== 保存 ==========

/** 保存：提交文档快照（带明细行配置），连同数据集编码、参数默认值、报表编号和版本号 */
async function save() {
  if (!reportCode || !reportId || wordVersion == null || !loaded.value) {
    message.error('文档没有加载成功，不能保存')
    return
  }
  if (restoring.value || pendingDataSets.value > 0) {
    // 按钮已禁用；快捷方式等其他入口同样拦住，避免提交不完整的数据集绑定
    message.warning('数据集还在加载，加载完成后再保存')
    return
  }
  if (saving.value) {
    return
  }
  saving.value = true
  try {
    const snapshot = docRef.value!.getSnapshot()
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
  // 工作台由 WorkbenchDesigner 自己加载
  if (designerMode === 'workbench') {
    return
  }
  await loadDataSetOptions()
  await design()
})
</script>

<template>
  <WorkbenchDesigner v-if="designerMode === 'workbench'" />
  <div
    v-else
    class="box-border h-100vh w-full flex overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Word 报表的设计权限（${AJ_PERMISSION.DOCUMENT.design}），请联系管理员`"
    />
    <template v-else>
      <!-- 左侧：数据集及字段，字段拖进正文或双击插入到光标处 -->
      <div
        class="aj-word-designer__datasets box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-r border-r-[#e8eaec] border-r-solid p-20px text-14px"
      >
        <div class="leading-30px">
          数据集管理
          <el-button class="ml-20px align-middle !text-16px" link @click="dataSetVisible = true">
            <Icon icon="ep:circle-plus" />
          </el-button>
        </div>
        <el-collapse v-model="activeNames">
          <el-collapse-item
            v-for="item in dataSet"
            :key="item.code"
            :title="item.unavailable ? item.name + '（已停用或不可选）' : item.name"
            :name="item.code"
          >
            <el-popconfirm :title="'确定删除' + item.name + '吗？'" @confirm="removeDataSet(item)">
              <template #reference>
                <el-button link class="absolute right-30px top-10px !text-[#333]">
                  <Icon icon="ep:close" />
                </el-button>
              </template>
            </el-popconfirm>
            <div v-if="item.unavailable" class="ml-10px text-12px leading-20px text-[#909399]">
              保存时保留该绑定，不能插入新字段；不再需要时删除
            </div>
            <div v-else class="ml-10px">
              <div
                v-for="field in item.sampleFields"
                :key="field"
                class="relative m-0 block w-full cursor-pointer leading-30px"
                draggable="true"
                :title="'拖入正文，或双击插入 ' + fieldToken(item.code, field)"
                @dragstart="onFieldDragStart(item.code, field, $event)"
                @dragend="onFieldDragEnd"
                @dblclick="insertField(item.code, field)"
              >
                <div class="px-10px hover:bg-[#f7fafd]">
                  <span>{{ field }}</span>
                </div>
              </div>
            </div>
          </el-collapse-item>
        </el-collapse>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          字段拖入正文、或双击插入到光标处，写成
          #{数据集编码.字段}；表格里的明细行在右侧「行设置」里设置
        </div>
      </div>

      <!-- 中间：工具栏与文档 -->
      <div class="relative min-w-0 flex-auto">
        <div class="aj-word-designer__toolbar absolute left-3px top-5px z-100 flex items-center">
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
            <el-button link :loading="importing" @click="openImport">
              <Icon icon="ep:upload" />
            </el-button>
          </el-tooltip>
          <input
            ref="fileInputRef"
            class="hidden"
            type="file"
            accept=".docx"
            @change="uploadWord"
          />
          <!-- 报表管理里的报表名称（只读）：名称在报表管理里修改 -->
          <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">
            {{ reportName }}
          </span>
        </div>
        <!-- 字段从左侧拖到正文上：插到光标处（先在正文里点一下放好光标） -->
        <div
          class="absolute inset-x-0 bottom-0 top-45px"
          @dragover.capture="onDocDragOver"
          @drop.capture="onDocDrop"
        >
          <UniverDoc ref="docRef" @selection="handleSelection" />
        </div>
      </div>

      <!-- 右侧：当前位置与明细行设置 -->
      <div
        class="box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-l border-l-[#e8eaec] border-l-solid p-20px text-14px"
      >
        <el-tabs v-model="activeTab">
          <el-tab-pane label="基础配置" name="first">
            <el-form label-width="70px">
              <el-form-item label="当前位置">
                <span class="text-13px text-[#606266]">{{ positionText }}</span>
              </el-form-item>
            </el-form>
            <div class="text-12px leading-18px text-[#909399]">
              单值字段写成
              #{数据集编码.字段}，预览、导出时服务端按数据集的第一行取值；表格里含字段的行可在「行设置」设为明细行
            </div>
          </el-tab-pane>
          <el-tab-pane v-if="activeRow" label="行设置" name="row">
            <el-form :model="rowForm" label-width="70px">
              <el-form-item label="位置">
                <span class="text-13px text-[#606266]">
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
          </el-tab-pane>
        </el-tabs>
      </div>

      <el-dialog v-model="dataSetVisible" title="数据集管理">
        <el-table
          :data="dataSetOptions"
          tooltip-effect="dark"
          class="w-full"
          max-height="60vh"
          @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column label="数据集名称" width="120" prop="name" />
          <el-table-column prop="description" label="数据集描述" width="180" />
          <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
        </el-table>
        <template #footer>
          <el-button @click="dataSetVisible = false">取 消</el-button>
          <el-button type="primary" @click="addSelectedDataSets">确定 </el-button>
        </template>
      </el-dialog>

      <!-- 导入 docx：按次选择处理方式，默认服务端；两种方式都只生成可预览的文档，点保存才写库 -->
      <el-dialog v-model="importVisible" title="导入docx" width="440px">
        <el-radio-group v-model="importMode" class="flex flex-col !items-start">
          <el-radio :value="IO_MODE.SERVER">服务端处理（默认）：上传到后端，用 POI 解析</el-radio>
          <el-radio v-if="ioCapabilities.docxImport" :value="IO_MODE.BROWSER">
            浏览器处理：用 yudao-univer 在本地解析，不上传文件
          </el-radio>
        </el-radio-group>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          导入后替换当前文档内容并列出不保留的元素，点「保存」才写库；处理失败时提示错误，不会自动换另一种方式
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
.aj-word-designer__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}

// 数据集折叠面板去掉上下边框；relative 是删除按钮（absolute）的定位参照
.aj-word-designer__datasets {
  :deep(.el-collapse) {
    position: relative;
    border-top: 0;
    border-bottom: 0;
  }

  :deep(.el-collapse-item__header) {
    border-bottom: 0 !important;
  }
}
</style>
