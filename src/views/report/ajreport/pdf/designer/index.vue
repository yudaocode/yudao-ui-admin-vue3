<!--
 * PDF 套打设计器（yudao-univer 工作台，布局同 Word 设计器工作台）：左栏（页面 / 数据集字段树）、画布、右侧属性面板由资源包的 pdf-workbench 入口提供，
 * 本页面是 AJ 宿主：顶部工具栏（返回、预览、保存、导入 PDF、数据集管理）与保存合同。
 * 报表内容是 yudao-univer PDF 快照（IPdfUnitData）：底图、页尺寸与顺序、套打元素，元素的 bindingField 为「数据集编码.字段」，
 * 由服务端按同一份合同取数、叠加生成 PDF；字段树、示例数据不写进模板。浏览器不取数、不填数。
 * PDF 没有经典设计器：资源包没有接口版本一致的 pdf-workbench 入口时提示更换资源包。
 * 预览由服务端按库里保存的内容填数后返回快照，并同次生成 PDF（pdfData，base64，只在预览响应里、不持久化）；导出 PDF 在查看器里完成；
 * 导入 PDF 只转换不保存（底图去掉活动内容），服务端返回去掉内容的 warnings。
 * PDF 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，Excel 没有）。
 !-->
<template>
  <div
    class="box-border h-100vh w-full flex flex-col overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 PDF 套打报表的设计权限（${AJ_PERMISSION.PDF.design}），请联系管理员`"
    />
    <el-result
      v-else-if="unavailableReason"
      class="w-full"
      icon="error"
      title="PDF 套打设计器不可用"
      :sub-title="unavailableReason"
    >
      <template #extra>
        <el-button @click="goBack">返回</el-button>
      </template>
    </el-result>
    <template v-else>
      <!-- 顶部：AJ 宿主工具栏 -->
      <div
        class="aj-pdf-workbench__toolbar box-border h-40px flex flex-[0_0_40px] items-center border-b border-b-[#e8eaec] border-b-solid px-6px"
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
        <el-tooltip effect="dark" content="导入PDF" placement="bottom-start">
          <el-button link :loading="importing" :disabled="!loaded || mounting" @click="openImport">
            <Icon icon="ep:upload" />
          </el-button>
        </el-tooltip>
        <input ref="fileInputRef" class="hidden" type="file" accept=".pdf" @change="uploadPdf" />
        <el-tooltip
          effect="dark"
          content="数据集管理：字段在左栏「数据集」页签，点击或拖到画布插入绑定元素"
          placement="bottom-start"
        >
          <el-button link @click="dataSetVisible = true">
            <Icon icon="ep:coin" />
            <span class="ml-2px text-13px">数据集（{{ dataSet.length }}）</span>
          </el-button>
        </el-tooltip>
        <!-- 报表管理里的报表名称（只读）：名称在报表管理里修改 -->
        <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">{{ reportName }}</span>
        <span class="flex-auto"></span>
        <span v-if="runtimeVersion" class="mr-8px text-12px text-[#909399]">
          工作台 {{ runtimeVersion }}
        </span>
      </div>

      <!-- yudao-univer PDF 工作台：左栏、画布、右侧属性面板 -->
      <div v-loading="mounting" class="relative min-h-0 flex-auto">
        <div ref="containerRef" class="wh-full"></div>
        <el-alert
          v-if="errorMessage"
          class="absolute left-16px right-16px top-16px z-10 !w-auto"
          type="error"
          show-icon
          :closable="false"
          :title="errorMessage"
        />
      </div>

      <!-- 数据集管理：已加入的数据集（字段在工作台左栏「数据集」页签），以及可加入的数据集 -->
      <el-dialog v-model="dataSetVisible" title="数据集管理" width="640px">
        <div class="mb-8px text-13px text-[#606266]">
          已加入（字段在工作台左栏「数据集」页签，点击或拖到画布插入）：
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
          @selection-change="(rows: DataSetApi.AjDataSetSimpleVO[]) => (dataSetSelection = rows)"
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

      <!-- 导入 PDF：同 Word，按次选择处理方式，默认服务端；只生成可预览的内容，点保存才写库 -->
      <el-dialog v-model="importVisible" title="导入PDF" width="440px">
        <el-radio-group v-model="importMode" class="flex flex-col !items-start">
          <el-radio :value="IO_MODE.SERVER">
            服务端处理（默认）：上传到后端，用 PDFBox 解析
          </el-radio>
          <el-radio v-if="ioCapabilities.pdfImport" :value="IO_MODE.BROWSER">
            浏览器处理：用 yudao-univer 在本地解析，不上传文件
          </el-radio>
        </el-radio-group>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          导入的文件作为新模板的底图（保留页数、页尺寸），替换当前全部内容，点「保存」才写库；处理失败时提示错误、当前内容不变，不会自动换另一种方式；已加入的数据集保持不变
        </div>
        <template #footer>
          <el-button @click="importVisible = false">取 消</el-button>
          <el-button type="primary" @click="chooseImportFile">选择文件</el-button>
        </template>
      </el-dialog>
    </template>
  </div>
</template>

<script lang="ts" setup>
import { ElMessageBox } from 'element-plus'
import { checkPermi } from '@/utils/permission'
import * as DataSetApi from '@/api/report/ajreport/dataset'
import * as PdfApi from '@/api/report/ajreport/pdf'
import type { UniverIoCapabilities } from '../../excel/components/univerRuntime'
import { AJ_PERMISSION } from '../../utils/constants'
import {
  UNIVER_PDF_WORKBENCH_ENTRY,
  assertContentSize,
  attachPdfWorkbenchStyle,
  buildImportedSnapshot,
  checkPdfWorkbench,
  getPdfIoCapabilities,
  loadUniverPdfWorkbench,
  parsePdfSnapshot,
  pickBaselineMetadata,
  stripHostMetadata,
  withHostDatasets,
  type AjPdfDatasetSchema,
  type AjPdfHandle,
  type AjPdfHostDataset,
  type AjPdfSnapshot,
  type UniverPdfRuntime
} from '../components/univerPdfs'

defineOptions({ name: 'AjPdfDesigner' })

/** 导入的处理方式 */
const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const

const route = useRoute()
const router = useRouter()
const message = useMessage()

const hasDesignPermission = checkPermi([AJ_PERMISSION.PDF.design])
const reportCode = route.query.reportCode as string | undefined

const containerRef = ref<HTMLElement>()
const fileInputRef = ref<HTMLInputElement>()
const unavailableReason = ref('') // 资源包没有可用的工作台入口时的原因
const mounting = ref(false)
const errorMessage = ref('')
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 报表管理里的报表名称，显示在工具栏
const runtimeVersion = ref('')

// 工作台入口与句柄：不放进响应式
let runtime: UniverPdfRuntime | null = null
let handle: AjPdfHandle | null = null
let mountElement: HTMLElement | null = null
let mountSeq = 0 // 每次挂载递增：晚到的挂载结果直接销毁（离开页面）
let unmounted = false
let releaseStyle: (() => void) | null = null // 移除工作台样式；离开页面时调用

// 报表编号：详情里取（还没保存过内容时也有），保存时带回，报表删除后同编码重建时旧设计器的保存被拒绝
let reportId: number | null = null
// 已保存内容的版本号：首次保存为空（详情里还没有保存过内容时不带 version），保存时带回做乐观锁，保存成功后更新为返回的新版本号
let pdfVersion: number | null = null
// 当前内容（库里的或导入的）自带的 metadata.datasets、sampleData：保存时还原，不写进宿主注入的字段树；只在内容替换成功后更新
let baselineMetadata: Record<string, unknown> = {}

// 是否已按库里的内容（或新建的空白文档）加载：加载失败时不允许保存，避免误保存覆盖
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
    !mounting.value &&
    !importing.value
)
const saveTip = computed(() => {
  if (loaded.value && (restoring.value || pendingDataSets.value > 0))
    return '数据集加载中，稍后保存'
  return '保存'
})

const dataSetOptions = ref<DataSetApi.AjDataSetSimpleVO[]>([]) // 可选的数据集（仅开启的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<DataSetApi.AjDataSetSimpleVO[]>([])
/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
type BoundDataSet = DataSetApi.AjDataSetByCodeVO & { unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([])
let savedSetParam: Record<string, any> = {} // 库里保存的查询参数：不可选的数据集保存时原样带回

// 浏览器处理能力：随资源包清单走，未声明时只有服务端
const ioCapabilities = ref<UniverIoCapabilities>({})
const importVisible = ref(false)
const importMode = ref<string>(IO_MODE.SERVER)

/** 左栏字段树的数据集（宿主形状，交给入口的 datasets、setDatasets；入口生成「数据集编码.字段」的字段键） */
const hostDatasets = (): AjPdfHostDataset[] =>
  dataSet.value
    .filter((item) => !item.unavailable)
    .map((item) => ({
      code: item.code,
      name: item.name,
      fields: (item.sampleFields || []).map((field) => String(field).trim())
    }))

/**
 * 入口没有 setDatasets 时注入到快照 metadata.datasets 的字段树（组件写到元素的 bindingField）。
 * 单值字段键为「数据集编码.字段」，服务端取第一行；另有一项「明细表」，键为数据集编码，服务端按行填表格
 */
const treeDatasets = (): AjPdfDatasetSchema[] =>
  dataSet.value
    .filter((item) => !item.unavailable)
    .map((item) => {
      const fields = (item.sampleFields || []).map((field) => String(field).trim())
      return {
        code: item.code,
        name: item.name,
        fields: [
          ...fields.map((field) => ({
            key: item.code + '.' + field,
            label: field,
            type: 'text' as const
          })),
          ...(fields.length
            ? [
                {
                  key: item.code,
                  label: item.name + '（明细表）',
                  type: 'table' as const,
                  columns: fields.map((field) => ({ field, header: field }))
                }
              ]
            : [])
        ]
      }
    })

/**
 * 数据集增删后更新左栏字段树。资源包提供 setDatasets 时只改 metadata.datasets、不进撤销栈，
 * 撤销不会把已删数据集的字段树带回来；没有提供时退回整份重新载入（会产生一条撤销记录，见 univerPdfs.ts 的集成点说明）。
 * 导入进行中不更新：导入替换快照时会带上当时的字段树
 */
watch(
  () => hostDatasets(),
  async () => {
    if (!handle || !loaded.value || mounting.value || importing.value) return
    try {
      await applyDatasets()
    } catch (error: any) {
      message.error('更新数据集字段失败：' + (error?.message || String(error)))
    }
  },
  { deep: true }
)

/** 把当前数据集写进左栏字段树：优先 setDatasets（不进撤销栈），没有时整份重新载入 */
const applyDatasets = async () => {
  if (!handle) return
  if (handle.setDatasets) await handle.setDatasets(hostDatasets())
  else await handle.loadSnapshot(withHostDatasets(handle.getSnapshot(), treeDatasets()))
}

/** 返回：有上一页时后退，否则回到 PDF 套打报表列表 */
const goBack = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/report/aj/pdf')
  }
}

/** 预览：新窗口打开查看器（服务端按库里保存的内容取数，未保存的修改不在预览里） */
const preview = () => {
  const routeUrl = router.resolve({ path: '/report/aj/pdf/viewer', query: { reportCode } })
  window.open(routeUrl.href, '_blank')
}

// ========== 工作台挂载 ==========

/** 销毁当前工作台实例并移除挂载节点 */
const destroyHandle = () => {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjPdfDesigner] 销毁工作台失败', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/** 挂载工作台；返回是否成功 */
const mountWorkbench = async (snapshot: AjPdfSnapshot | null) => {
  const seq = ++mountSeq
  destroyHandle()
  mounting.value = true
  errorMessage.value = ''
  try {
    // 1. 样式与入口脚本（首次下载，之后复用）；样式本组件只持有一份，离开后才挂上的立即释放
    if (!releaseStyle) {
      const release = await attachPdfWorkbenchStyle()
      if (unmounted || releaseStyle) release()
      else releaseStyle = release
      if (unmounted) return false
    }
    runtime = await loadUniverPdfWorkbench()
    runtimeVersion.value = runtime.RUNTIME.version
    if (seq !== mountSeq || unmounted || !containerRef.value) return false
    // 2. 挂到新的子节点上；创建失败时移除节点
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    let created: AjPdfHandle
    try {
      created = await runtime.mountPdf(element, {
        mode: 'workbench',
        locale: 'zh-CN',
        // 新建时为空，入口按默认 A4 空白页创建
        snapshot: snapshot ?? undefined,
        datasets: hostDatasets(),
        // 设计时开放后端已支持的单页表格（明细表，bindingField 为数据集编码）；其余元素类型、图形类型用入口默认
        scope: runtime.AJ_PDF_SCOPE
          ? { elementTypes: [...runtime.AJ_PDF_SCOPE.elementTypes, 'table'] }
          : undefined,
        // 只在 handle.save() 时回调（入口没有保存快捷键，宿主也不调用它）；接上是为了万一被调用时仍走宿主的保存合同
        onSave: () => save(),
        // 同 Word 工作台：被拦截的组件能力、需要告知的结果都提示出来
        onBlocked: (blocked) => message.warning(blocked.reason),
        onNotice: (text) => message.warning(text)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 创建期间已离开页面或又开始了新的挂载：直接销毁
    if (seq !== mountSeq || unmounted) {
      created.dispose()
      element.remove()
      return false
    }
    handle = created
    mountElement = element
    // 入口不认 datasets 选项（没有 setDatasets）时，按快照注入字段树
    if (!created.setDatasets && hostDatasets().length) await applyDatasets()
    return true
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
    console.error(error)
    return false
  } finally {
    if (seq === mountSeq) mounting.value = false
  }
}

// ========== 加载 ==========

/** 加载已保存的设计：先加回已引用且仍开启的数据集（字段树随快照注入），再挂载工作台 */
const design = async () => {
  if (!reportCode) {
    message.error('缺少报表编码 reportCode')
    return
  }
  let data: PdfApi.AjPdfVO | null
  try {
    data = await PdfApi.getPdf(reportCode)
  } catch {
    // 请求失败时宿主已提示；不创建空白文档，避免误保存覆盖
    return
  }
  if (!data?.reportId) {
    message.error('报表不存在或不是 PDF 套打报表')
    return
  }
  reportId = data.reportId
  pdfVersion = data.version ?? null
  reportName.value = data.reportName ?? ''
  // 还没有保存过内容时为空，新建空白文档（首次保存不带 version）
  let snapshot: AjPdfSnapshot | null
  try {
    snapshot = parsePdfSnapshot(data.content)
  } catch {
    message.error('报表内容格式不正确，无法加载')
    return
  }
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
  if (!(await mountWorkbench(snapshot))) return
  baselineMetadata = pickBaselineMetadata(snapshot)
  loaded.value = true
}

/** 解析库里保存的查询参数；不是 JSON 对象时按空处理 */
const parseSetParam = (setParam?: string) => {
  try {
    const value = setParam ? JSON.parse(setParam) : {}
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/** 加入已登记但不可选的数据集：只有编码，不能插入新字段；保存时连同保存的查询参数原样带回 */
const addUnavailableDataSet = (code: string) => {
  if (dataSet.value.some((item) => item.code === code)) return
  dataSet.value.push({ code, name: code, type: '', unavailable: true })
}

// ========== 导入 PDF（同 Word） ==========

/** 打开导入弹窗：按资源包清单决定是否提供浏览器处理，每次默认服务端 */
const openImport = async () => {
  // 浏览器处理：清单声明支持、且入口提供严格解析时才出现
  const capabilities = await getPdfIoCapabilities(UNIVER_PDF_WORKBENCH_ENTRY)
  ioCapabilities.value = {
    ...capabilities,
    pdfImport: !!capabilities.pdfImport && typeof runtime?.io?.decodePdf === 'function'
  }
  importMode.value = IO_MODE.SERVER
  importVisible.value = true
}

/** 用导入的快照替换工作台内容；失败时尽量还原替换前的内容再抛出，不留下半个模板 */
const replaceSnapshot = async (next: AjPdfSnapshot) => {
  const current = handle!
  const previous = current.getSnapshot()
  try {
    await current.loadSnapshot(next)
  } catch (error) {
    try {
      await current.loadSnapshot(previous)
    } catch (restoreError) {
      console.error('[AjPdfDesigner] 还原导入前的内容失败', restoreError)
    }
    throw error
  }
}

/** 关闭导入弹窗并打开文件选择框 */
const chooseImportFile = () => {
  importVisible.value = false
  fileInputRef.value?.click()
}

/**
 * 导入 PDF：两种方式都得到同形的干净快照（只有底图、页数与页尺寸，替换整个模板，同后端导入），载入工作台并列出提示；
 * 用户点保存才写库。已加入的数据集保持不变，导入后左栏字段树照常可用。失败时明确提示、导入前的模板不变，不换另一种方式
 */
const uploadPdf = async (evt: Event) => {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  // 清空 input，同一个文件可以再次选择
  input.value = ''
  if (!file) return
  if (file.name.split('.').pop()?.toLowerCase() !== 'pdf') {
    message.error('只支持上传 pdf 文件')
    return
  }
  if (!handle) {
    message.error('工作台没有加载成功，不能导入')
    return
  }
  const mode = importMode.value
  importing.value = true
  try {
    // 1. 两种方式都先得到一份干净快照（只有底图、页数与页尺寸），这一步失败时工作台里的模板不动
    let snapshot: AjPdfSnapshot | null
    let warnings: { message: string }[]
    if (mode === IO_MODE.BROWSER) {
      // 浏览器处理：由资源包严格解析（坏文件、加密、非 PDF 直接报错），不用组件原生的原位换底图导入
      const decodePdf = runtime?.io?.decodePdf
      if (!decodePdf) throw new Error('当前资源包没有提供浏览器严格解析（io.decodePdf）')
      const decoded = await decodePdf(new Uint8Array(await file.arrayBuffer()), file.name)
      snapshot = buildImportedSnapshot(decoded, file.name)
      // 超过 content 列上限的内容无法保存：替换当前内容前拦下，当前模板不变（服务端导入由后端校验）
      assertContentSize(snapshot)
      warnings = (decoded.warnings ?? []).map((item) => ({ message: String(item) }))
    } else {
      const result = await PdfApi.importPdf(file)
      snapshot = parsePdfSnapshot(result?.content)
      // 服务端去掉的活动内容（脚本、打开动作、附件等）逐条提示
      warnings = result?.warnings ?? []
    }
    if (!snapshot) {
      message.error('读取 PDF 文件内容失败')
      return
    }
    // 2. 替换工作台内容；成功后才换底稿 metadata，失败时还原导入前的模板
    await replaceSnapshot(
      handle.setDatasets ? snapshot : withHostDatasets(snapshot, treeDatasets())
    )
    baselineMetadata = pickBaselineMetadata(snapshot)
    // 换内容后重新写入字段树（不进撤销栈）
    if (handle.setDatasets) await handle.setDatasets(hostDatasets())
    const pageCount = snapshot.document?.pageOrder?.length
    const via = (mode === IO_MODE.BROWSER ? '浏览器处理' : '服务端处理') + `，共 ${pageCount} 页`
    if (warnings.length) {
      // 提示逐条显示（文字节点，不按 HTML 解析）
      ElMessageBox.alert(
        h(
          'div',
          warnings.map((item) => h('div', '· ' + item.message))
        ),
        `已导入（${via}），以下内容不保留或有限制，点保存才写库`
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

// ========== 数据集（同 Word） ==========

/** 加载可选的数据集 */
const loadDataSetOptions = async () => {
  try {
    dataSetOptions.value = (await DataSetApi.getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/** 加入弹窗里勾选的数据集 */
const addSelectedDataSets = async () => {
  dataSetVisible.value = false
  for (const item of dataSetSelection.value) {
    const data = await fetchDataSet(item.code)
    if (data) pushDataSet(data)
  }
}

/** 取数据集的字段与参数；请求期间计入 pendingDataSets（不允许保存），失败时为 null */
const fetchDataSet = async (setCode: string) => {
  pendingDataSets.value++
  try {
    return (await DataSetApi.getDataSetByCode(setCode)) || null
  } catch {
    return null
  } finally {
    pendingDataSets.value--
  }
}

/** 加入取到的数据集；已加入的不重复加 */
const pushDataSet = (data: DataSetApi.AjDataSetByCodeVO) => {
  if (dataSet.value.some((item) => item.code === data.code)) return
  dataSet.value.push(data)
}

/** 移除已加入的数据集：先确认（同 Word） */
const confirmRemoveDataSet = async (target: BoundDataSet) => {
  try {
    await message.confirm('确定删除' + target.name + '吗？')
  } catch {
    return
  }
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

// ========== 保存 ==========

/** 保存：提交快照（去掉宿主注入的字段树），连同数据集编码、参数默认值、报表编号和版本号 */
const save = async () => {
  if (!reportCode || !reportId || !loaded.value || !handle) {
    message.error('文档没有加载成功，不能保存')
    return
  }
  if (restoring.value || pendingDataSets.value > 0) {
    // 按钮已禁用；组件内部触发的保存同样拦住，避免提交不完整的数据集绑定
    message.warning('数据集还在加载，加载完成后再保存')
    return
  }
  if (importing.value || mounting.value) {
    message.warning('正在导入或加载，完成后再保存')
    return
  }
  if (saving.value) return
  saving.value = true
  try {
    const snapshot = stripHostMetadata(handle.getSnapshot(), baselineMetadata)
    const setParams: Record<string, Record<string, any>> = {}
    for (const item of dataSet.value) {
      if (item.unavailable) {
        // 不可选的数据集：保存的查询参数原样带回
        if (savedSetParam[item.code] !== undefined) setParams[item.code] = savedSetParam[item.code]
      } else if (item.dataSetParams?.length) {
        // 同 Excel、Word 报表：参数默认值用数据集的示例值
        setParams[item.code] = Object.fromEntries(
          item.dataSetParams.map((param) => [param.name, param.sampleValue])
        )
      }
    }
    // 版本号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖；需刷新后再改
    pdfVersion = await PdfApi.savePdf({
      reportId,
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(snapshot),
      version: pdfVersion
    })
    savedSetParam = setParams
    message.success('保存成功')
  } catch (error: any) {
    // 接口错误宿主已提示；文档未就绪等本地错误在此提示
    if (error instanceof Error && !(error as any).isAxiosError) message.error(error.message)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (!hasDesignPermission) return
  const workbench = await checkPdfWorkbench()
  if (!workbench.available) {
    // 没有经典设计器可回退：原因里含资源地址未配置、清单读不到、入口缺失或接口版本不一致
    unavailableReason.value = workbench.reason
    return
  }
  await loadDataSetOptions()
  await design()
})

// 离开页面：销毁工作台实例、移除挂载节点与工作台样式；还在进行的挂载完成后直接销毁
onBeforeUnmount(() => {
  unmounted = true
  mountSeq++
  destroyHandle()
  releaseStyle?.()
  releaseStyle = null
})
</script>

<style scoped lang="scss">
// 工具栏的图标按钮：覆盖 el-button 链接按钮的内边距、字号、颜色
.aj-pdf-workbench__toolbar :deep(.el-button) {
  padding: 0 6px;
  margin-left: 0;
  font-size: 18px;
  color: #000;
}
</style>
