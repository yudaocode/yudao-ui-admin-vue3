<!--
 * PDF 套打查看器（布局同 Word 报表查看器），也供匿名分享页复用：
 * 传入 shareToken 时不做权限检查，请求改走 /report/aj/share-access/pdf-*，带 Aj-Share-Token，且不带登录令牌、401 不跳登录页。
 * 画面是服务端预览同次生成的 PDF（pdfData），用对象地址交给浏览器原生 PDF 查看显示，与下载的几何、表格一致；显示不再另调导出、不重复取数。
 * 导出 PDF 按次选择：服务端处理（默认）按屏幕上这一版预览的查询参数重新取数生成。浏览器处理不重新取数：
 * 后台用同次预览返回的已填快照，由资源包的 io.encodePdf 生成，超出浏览器能力的内容（如表格）报错，不静默跳过；
 * 匿名分享的预览只返回最终 PDF、没有快照，直接保存屏幕上这一份预览 PDF，不需要资源包。
 * 打印直接打印屏幕上这一份 PDF。预览失败（取数失败或返回的不是 PDF）时不算这一版，导出、打印仍用上一版成功的预览，没有时不可用。
 !-->
<template>
  <div class="h-100vh w-full flex flex-col overflow-hidden bg-white">
    <el-result
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有查看该 PDF 套打报表的权限（${AJ_PERMISSION.PDF.query}），请联系管理员`"
    />
    <template v-else>
      <div
        class="flex flex-[0_0_36px] items-center overflow-x-auto overflow-y-hidden border-b border-b-[#e8eaec] border-b-solid px-12px"
      >
        <el-button
          v-if="paramGroups.length"
          class="mr-16px !text-[#444]"
          link
          @click="collapsed = !collapsed"
        >
          <Icon :icon="collapsed ? 'ep:d-arrow-right' : 'ep:d-arrow-left'" class="mr-4px" />
          查询条件
        </el-button>
        <!-- 导出 PDF：默认服务端；浏览器处理在后台要资源包声明支持、有已填快照才可选，匿名分享保存当前预览 PDF，始终可选 -->
        <el-dropdown
          v-if="canExport && browserExportEnabled"
          trigger="click"
          :disabled="exporting || !outputReady"
          @command="handleExport"
        >
          <el-button
            class="mr-16px !text-[#444]"
            link
            :loading="exporting"
            :disabled="!outputReady"
          >
            <Icon icon="ep:download" class="mr-4px" />导出PDF
            <Icon icon="ep:arrow-down" class="ml-2px" />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="IO_MODE.SERVER">
                服务端处理（默认）：按当前查询条件重新取数生成
              </el-dropdown-item>
              <el-dropdown-item v-if="shareToken" :command="IO_MODE.BROWSER">
                浏览器处理：保存当前预览 PDF，不重新取数
              </el-dropdown-item>
              <el-dropdown-item v-else :command="IO_MODE.BROWSER" :disabled="!rendered?.snapshot">
                浏览器处理：用当前预览的数据在浏览器生成，不重新取数
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button
          v-else-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(IO_MODE.SERVER)"
        >
          <Icon icon="ep:download" class="mr-4px" />导出PDF
        </el-button>
        <!-- 打印：打印屏幕上这一份服务端生成的 PDF，不重新请求 -->
        <el-button
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <Icon icon="ep:printer" class="mr-4px" />打印
        </el-button>
        <span class="ml-auto truncate text-12px text-[#909399]">只读预览</span>
      </div>
      <div class="relative min-h-0 flex flex-auto">
        <!-- 查询栏：参数来自服务端返回的查询参数（数据集声明的参数） -->
        <div
          v-if="paramGroups.length"
          class="box-border rounded-4px bg-white text-14px transition-all duration-200 ease-in-out"
          :class="
            collapsed
              ? 'flex-[0_0_0px] w-0 overflow-hidden p-0'
              : 'flex-[0_0_200px] w-200px overflow-y-auto p-20px border-r border-r-[#e8eaec] border-r-solid shadow-[2px_0_8px_rgba(0,0,0,0.1)]'
          "
        >
          <el-form @submit.prevent>
            <h2 class="text-14px leading-30px">查询条件</h2>
            <div v-for="group in paramGroups" :key="group.name">
              <h4 class="text-12px">{{ group.name }}</h4>
              <div v-for="param in group.children" :key="param.name" class="mb-10px text-12px">
                <label class="leading-20px">{{ param.name }}：</label>
                <el-input v-model="param.value" />
              </div>
            </div>
            <el-button class="w-full" :loading="loading" @click="searchPreview">查询</el-button>
          </el-form>
        </div>
        <!-- 服务端同次生成的 PDF：浏览器原生 PDF 查看（对象地址，换版或离开页面时释放） -->
        <div v-loading="loading" class="relative min-w-0 flex-auto bg-[#f5f7fa]">
          <iframe
            v-if="rendered"
            ref="frameRef"
            :key="rendered.url"
            class="block wh-full border-0"
            :src="rendered.url"
            :title="fileName || currentReportCode || 'PDF'"
          ></iframe>
          <el-empty v-else-if="!loading" description="暂无预览" />
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import * as PdfApi from '@/api/report/ajreport/pdf'
import * as ShareAccessApi from '@/api/report/ajreport/share/access'
import { AJ_PERMISSION } from '../../utils/constants'
import {
  AJ_PDF_ENCODE_OPTIONS,
  PDF_MIME_TYPE,
  UNIVER_PDF_ENTRY,
  decodePdfData,
  getPdfIoCapabilities,
  loadUniverPdfRuntime,
  parsePdfSnapshot,
  toPdfBlob,
  type AjPdfSnapshot
} from '../components/univerPdfs'

defineOptions({ name: 'AjPdfViewer' })

/** 导出的处理方式 */
const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const

const props = defineProps({
  // 匿名分享令牌；传入后走匿名接口并跳过权限检查
  shareToken: {
    type: String,
    default: ''
  },
  // 报表编码；不传时取路由参数 reportCode（分享场景由令牌决定报表，可不传）
  reportCode: {
    type: String,
    default: ''
  },
  // 导出文件名（不含扩展名）；分享场景没有报表编码时使用报表名称
  fileName: {
    type: String,
    default: ''
  },
  // 访问令牌被服务端判为失效时，换取新令牌的方法；换不到会抛错
  refreshToken: {
    type: Function as PropType<() => Promise<string>>,
    default: null
  }
})

/** 查询表单的一组：数据集编码及其参数 */
interface ParamGroup {
  name: string
  children: { name: string; value: any }[]
}

const route = useRoute()
const message = useMessage()

const frameRef = ref<HTMLIFrameElement>() // 显示 PDF 的 iframe，打印直接调用它的 print
const paramGroups = ref<ParamGroup[]>([]) // 查询表单
const collapsed = ref(true) // 默认收起查询栏
const loading = ref(false)
const exporting = ref(false)
const pdfExportCapable = ref(false) // 资源包是否声明并提供浏览器 PDF 导出（见 checkBrowserExport）
/**
 * 屏幕上这一版预览：服务端返回的 PDF 能解出来才记下。blob 是解出来的这份 PDF（匿名的浏览器处理直接保存它），
 * url 是它的对象地址（换版、离开页面时释放）；
 * snapshot 是同次预览返回的已填快照（后台的浏览器处理只编码它；匿名预览不返回，为空）；
 * setParam 是这一版实际使用的查询参数 { 数据集编码: { 参数名: 值 } }，服务端导出原样回传重新取数。
 * 取数失败或返回的不是 PDF 时屏幕上还是上一版，保持不变
 */
const rendered = shallowRef<{
  blob: Blob
  url: string
  snapshot: AjPdfSnapshot | null
  setParam: Record<string, Record<string, any> | null>
} | null>(null)
// 查询表单对应的查询参数：预览成功时取服务端返回的，首次预览失败时（仅后台）取模板保存的
let setParamObject: Record<string, Record<string, any> | null> = {}
// 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
let setParamText = ''
// 页面已离开：预览请求、资源包能力检查返回后不再更新页面（不再创建 PDF 对象地址）
let unmounted = false

const currentReportCode = computed(
  () => props.reportCode || (route.query.reportCode as string | undefined) || ''
)
const canExport = computed(() => !!props.shareToken || !!currentReportCode.value)
const hasViewPermission = computed(
  () => !!props.shareToken || checkPermi([AJ_PERMISSION.PDF.query, AJ_PERMISSION.PDF.design])
)
// 浏览器处理：匿名分享保存当前预览 PDF，不需要资源包，始终可用；后台以资源包声明的能力为准
const browserExportEnabled = computed(() => !!props.shareToken || pdfExportCapable.value)
// 导出、打印：查询中、或屏幕上没有成功的预览时不可用
const outputReady = computed(() => !loading.value && !!rendered.value)

/** 匿名请求：提示「链接已失效」时先换一次新令牌再重试一次；换不到则由分享页切到失效状态 */
const withShareToken = async <T,>(request: (token: string) => Promise<T>): Promise<T> => {
  try {
    return await request(props.shareToken)
  } catch (error: any) {
    if (!props.refreshToken || !/失效/.test(error?.message || '')) throw error
    const token = await props.refreshToken()
    return await request(token)
  }
}

/** 解析 JSON 对象文本；不是对象或解析失败时返回 fallback */
const parseJson = <T,>(text: string | undefined, fallback: T): T => {
  try {
    const value = text ? JSON.parse(text) : null
    return value && typeof value === 'object' ? value : fallback
  } catch {
    return fallback
  }
}

/** 按 setParamObject 渲染查询表单：分组为 null 时同 Excel 查看器，当作没有参数的空分组 */
const renderForm = () => {
  paramGroups.value = Object.entries(setParamObject).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => ({
      name: paramName,
      value
    }))
  }))
}

/**
 * 表单值转成提交的参数值（同 Excel、Word 查看器）：数组用英文逗号拼接；undefined 提交空串，保留参数键；
 * null（模板已有的 NULL）原样提交，仍绑定 SQL NULL；其他原样
 */
const toParamValue = (value: any) => {
  if (Array.isArray(value)) return value.join(',')
  return value === undefined ? '' : value
}

/** 查询：按表单里的参数重新预览 */
const searchPreview = () => {
  const setParam = Object.fromEntries(
    paramGroups.value.map((group) => [
      group.name,
      Object.fromEntries(group.children.map((param) => [param.name, toParamValue(param.value)]))
    ])
  )
  setParamText = JSON.stringify(setParam)
  preview()
}

/**
 * URL 中的查询参数初值（同 Excel、Word 查看器）：只取模板已声明的参数，键为「数据集编码.参数名」或「参数名」，前者优先；
 * 未声明的键忽略。只有后台能读到模板的参数声明，匿名分享不读模板
 */
const buildUrlSetParam = (declared: Record<string, Record<string, any> | null>) => {
  const urlValue = (key: string) => {
    if (key === 'reportCode') return undefined
    const value = route.query[key]
    if (value == null) return undefined
    return Array.isArray(value) ? value.filter((item) => item != null).join(',') : value
  }
  let hit = false
  const setParam = Object.fromEntries(
    Object.entries(declared).map(([setCode, params]) => {
      if (!params) return [setCode, params]
      const merged = { ...params }
      for (const paramName of Object.keys(params)) {
        const value = urlValue(setCode + '.' + paramName) ?? urlValue(paramName)
        if (value === undefined) continue
        merged[paramName] = value
        hit = true
      }
      return [setCode, merged]
    })
  )
  return hit ? setParam : null
}

/**
 * 预览：服务端按报表编码与查询参数取数、填好数据并生成 PDF，同次返回的 PDF 直接显示
 *
 * @return 是否预览成功
 */
const preview = async () => {
  loading.value = true
  try {
    let data: { content?: string; pdfData?: string; setParam?: string } | null
    try {
      data = props.shareToken
        ? await withShareToken((token) =>
            ShareAccessApi.previewSharePdf(token, { setParam: setParamText })
          )
        : await PdfApi.previewPdf({ reportCode: currentReportCode.value, setParam: setParamText })
    } catch (error) {
      // 管理端接口错误宿主已提示；匿名接口的错误在这里提示。屏幕上仍是上一版预览，导出、打印照旧用它
      if (props.shareToken && error instanceof Error) message.error(error.message)
      return false
    }
    if (!data) {
      message.warning('报表还没有保存过内容')
      return false
    }
    // 1. 服务端同次生成的 PDF：没有或不是 PDF 时不算这一版，屏幕上仍是上一版
    let blob: Blob
    try {
      if (!data.pdfData) throw new Error('预览没有返回服务端生成的 PDF（pdfData）')
      blob = decodePdfData(data.pdfData)
    } catch (error: any) {
      message.error('预览失败：' + error.message)
      return false
    }
    // 2. 同次的已填快照（仅后台返回）：只给后台的浏览器处理导出用，解析不了时只是不能用浏览器处理；
    // 匿名预览没有快照，浏览器处理直接保存上面这份 PDF
    let snapshot: AjPdfSnapshot | null = null
    if (!props.shareToken) {
      try {
        snapshot = parsePdfSnapshot(data.content)
      } catch (error) {
        console.warn('[AjPdfViewer] 预览返回的快照解析失败，浏览器处理导出不可用', error)
      }
    }
    if (unmounted) return false
    // 匿名预览不返回查询参数，没有查询表单，按库里保存的默认值取数（导出回传空对象）
    const setParam = data.setParam !== undefined ? parseJson(data.setParam, {}) : {}
    if (data.setParam !== undefined) {
      setParamObject = setParam
      renderForm()
    }
    // 3. 换成新的对象地址；旧地址等画面换掉后释放
    const previous = rendered.value
    rendered.value = { blob, url: URL.createObjectURL(blob), snapshot, setParam }
    if (previous) nextTick(() => URL.revokeObjectURL(previous.url))
    return true
  } finally {
    loading.value = false
  }
}

/**
 * 读取模板保存的查询参数作为查询表单（仅后台，get 查询或设计权限都可访问）；匿名分享不读模板
 *
 * @param mergeUrl 是否按已声明的参数合并 URL 初值，作为首次预览的查询参数
 * @return 是否读到了模板
 */
const loadTemplate = async (mergeUrl: boolean) => {
  if (props.shareToken) return false
  let detail: PdfApi.AjPdfVO | null
  try {
    detail = await PdfApi.getPdf(currentReportCode.value)
  } catch {
    // 接口错误宿主已提示；读不到模板时照常按保存的默认值预览
    return false
  }
  if (!detail) return false
  setParamObject = parseJson(detail.setParam, {})
  const urlSetParam = mergeUrl ? buildUrlSetParam(setParamObject) : null
  if (urlSetParam) {
    setParamObject = urlSetParam
    setParamText = JSON.stringify(urlSetParam)
  }
  renderForm()
  return true
}

/**
 * 打开页面（同 Word 查看器）：URL 带了查询参数时（仅后台），先读模板、按已声明的参数合并 URL 初值，再做首次预览；
 * 首次预览失败（如必填参数没有默认值）时，读模板渲染查询表单并展开，供修改参数后重查
 */
const loadInitial = async () => {
  const templateLoaded =
    !props.shareToken &&
    Object.keys(route.query).some((key) => key !== 'reportCode') &&
    (await loadTemplate(true))
  if (await preview()) return
  if ((templateLoaded || (await loadTemplate(false))) && paramGroups.value.length) {
    collapsed.value = false
  }
}

/** 导出文件名 */
const exportFileName = () => (currentReportCode.value || props.fileName || 'report') + '.pdf'

/**
 * 导出 PDF：服务端按屏幕上这一版预览的查询参数重新取数生成（以它为准）；
 * 浏览器处理不重新取数：匿名分享直接保存屏幕上这一份预览 PDF；后台用同次预览的已填快照，由资源包 io.encodePdf 生成，
 * 超出浏览器能力的内容报错。失败时明确提示，不自动换另一种方式
 */
const handleExport = async (mode: string) => {
  exporting.value = true
  try {
    let blob: Blob
    const current = rendered.value
    if (!current) throw new Error('还没有预览结果，请先查询')
    if (mode === IO_MODE.BROWSER && props.shareToken) {
      // 匿名：保存当前预览 PDF（即屏幕上显示、打印的同一份），不重新取数、不加载资源包
      blob = current.blob
    } else if (mode === IO_MODE.BROWSER) {
      if (!current.snapshot) throw new Error('当前预览没有可在浏览器生成的数据')
      await message.confirm(
        '浏览器处理用当前预览的数据在浏览器生成 PDF，不重新取数；超出浏览器范围的内容（如表格）会报错，这时请改用服务端处理。字体与排版可能与屏幕上的服务端结果不同。继续吗？',
        '浏览器处理导出'
      )
      const { encodePdf } = (await loadUniverPdfRuntime()).io
      // 浏览器生成范围的校验由宿主传入
      const bytes = await encodePdf(current.snapshot, AJ_PDF_ENCODE_OPTIONS)
      // 确认、生成期间离开页面时不下载；预览已换版时不下载旧内容
      if (unmounted) return
      if (!outputReady.value || rendered.value !== current) {
        throw new Error('预览已经更新，请重新导出')
      }
      blob = toPdfBlob(bytes, '浏览器生成的结果')
    } else {
      const data = { setParam: JSON.stringify(current.setParam) }
      blob = props.shareToken
        ? await withShareToken((token) => ShareAccessApi.exportSharePdf(token, data))
        : await PdfApi.exportPdf({ reportCode: currentReportCode.value, ...data })
    }
    download.file(blob, exportFileName(), PDF_MIME_TYPE)
  } catch (error: any) {
    // 取消确认时不提示；管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
    if (error === 'cancel' || error === 'close') return
    if (error instanceof Error && (props.shareToken || !(error as any).isAxiosError)) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服务端处理再试' : ''
      message.error(`导出失败：${error.message}${tip}`)
    }
  } finally {
    exporting.value = false
  }
}

/**
 * 打印：直接打印屏幕上这一份服务端生成的 PDF，不重新请求；
 * 浏览器不允许在 iframe 里打印 PDF 时，改为新窗口打开，由用户在 PDF 查看器里打印（同 Word 查看器）
 */
const handlePrint = () => {
  const current = rendered.value
  if (!current) return
  try {
    frameRef.value!.contentWindow!.focus()
    frameRef.value!.contentWindow!.print()
  } catch {
    window.open(current.url, '_blank')
  }
}

/**
 * 后台的浏览器处理导出是否可用：清单声明 pdfExport、且 pdf 入口确实提供 io.encodePdf（同设计器的导入）。
 * 在预览之外单独查询，资源包慢或失败只是不出现浏览器处理，不阻塞服务端预览；匿名分享保存当前预览 PDF，不需要查询
 */
const checkBrowserExport = async () => {
  try {
    if (!(await getPdfIoCapabilities(UNIVER_PDF_ENTRY)).pdfExport) return
    const runtime = await loadUniverPdfRuntime()
    if (!unmounted) pdfExportCapable.value = typeof runtime.io?.encodePdf === 'function'
  } catch (error) {
    console.warn('[AjPdfViewer] 浏览器处理导出不可用', error)
  }
}

onMounted(() => {
  if (!hasViewPermission.value) return
  // 预览立即开始；后台的浏览器处理能力在旁边单独检查，不阻塞预览；匿名分享不读清单、不加载资源包
  loadInitial()
  if (!props.shareToken) checkBrowserExport()
})

// 离开页面：释放这一版 PDF 的对象地址
onBeforeUnmount(() => {
  unmounted = true
  if (rendered.value) URL.revokeObjectURL(rendered.value.url)
})
</script>
