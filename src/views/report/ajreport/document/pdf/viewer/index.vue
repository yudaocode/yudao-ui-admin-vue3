<!-- PDF 报表查看器，也供匿名分享页复用 -->
<!--
 * 传入 shareToken 时走 /report/aj/share-access/document-preview 等匿名接口，
 * 带 Aj-Share-Token，不做权限检查、不带登录令牌、401 不跳登录页。
 * 预览：预览接口按查询参数返回已填快照（匿名为按渲染白名单组装的公开快照），资源包 io.encodePdf 用中文字体
 * （见 univerPdfs.ts 的 resolveAjPdfFonts）在浏览器生成一次 PDF；只读查看显示它，不可用时由浏览器自带的 PDF 查看显示同一份。
 * 失败时清掉画面、显示原因，不改用服务端生成。
 * 打印、浏览器处理导出都用屏幕上这一份；服务端处理导出按当前查询条件重新取数，由服务端生成。
 !-->
<script lang="ts" setup>
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjShareDocumentRespVO } from '@/api/report/ajreport/share/access'
import type {
  AjPdfRenderWarning,
  AjPdfViewHandle,
  UniverPdfRuntime
} from '../components/univer-pdfs'

import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { exportDocument, getDocumentDesign, previewDocument } from '@/api/report/ajreport/document'
import { exportShareDocument, previewShareDocument } from '@/api/report/ajreport/share/access'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'

import {
  PDF_MIME_TYPE,
  ajPdfBrowserRenderValidator,
  buildAjPdfRenderOptions,
  describeAjPdfRenderError,
  loadAjPdfBrowserRuntime,
  loadUniverPdfView,
  parsePdfSnapshot,
  resolveAjPdfFonts,
  toPdfBlob
} from '../components/univer-pdfs'

defineOptions({ name: 'AjPdfViewer' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 导出的处理方式

const props = defineProps({
  // 内嵌查看时填满父容器，独立查看时使用整屏高度
  embedded: {
    type: Boolean,
    default: false
  },
  // 匿名分享访问令牌，传入时使用匿名接口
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

const containerRef = ref<HTMLElement>() // 只读查看的挂载容器
const paramGroups = ref<ParamGroup[]>([]) // 查询表单
const collapsed = ref(true) // 默认收起查询栏
const loading = ref(false)
const exporting = ref(false)
const fontLabel = ref('') // 中文字体来源（标题栏悬停提示）
/**
 * 屏幕上这一版预览：浏览器生成成功才记下。blob 是这份 PDF，打印、浏览器处理导出都用它；
 * url 是它的对象地址（打印、回退显示用，换版、离开页面时释放）；
 * setParam 是这一版实际使用的查询参数 { 数据集编码: { 参数名: 值 } }，服务端处理导出原样回传重新取数；
 * fallback 为空时由只读查看显示，否则是它不可用的原因，改由浏览器自带的 PDF 查看显示。
 * 预览失败时清掉（见 failPreview）
 */
const rendered = shallowRef<{
  blob: Blob
  url: string
  setParam: Record<string, Record<string, any> | null>
  fallback: string
} | null>(null)
const previewError = ref('') // 预览失败的原因：屏幕上还没有预览时显示在空白处
// 当前的只读查看及其挂载节点：每次预览各用一个子节点，换版、离开页面时连同节点一起销毁
let viewHandle: AjPdfViewHandle | null = null
let viewElement: HTMLElement | null = null
// 打印用的隐藏 iframe：下次打印或离开页面时移除（PDF 地址归 rendered，不在这里释放）
let printFrame: HTMLIFrameElement | null = null
// 查询表单对应的查询参数：预览成功时取服务端返回的，首次预览失败时（仅后台）取模板保存的
let setParamObject: Record<string, Record<string, any> | null> = {}
// 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
let setParamText = ''
// 页面已离开：预览请求返回后不再更新页面（不再创建 PDF 对象地址）
let unmounted = false

const currentReportCode = computed(
  () => props.reportCode || (route.query.reportCode as string | undefined) || ''
)
const canExport = computed(() => !!props.shareToken || !!currentReportCode.value)
const hasViewPermission = computed(
  () =>
    !!props.shareToken || checkPermi([AJ_PERMISSION.DOCUMENT.query, AJ_PERMISSION.DOCUMENT.design])
)
const outputReady = computed(() => !loading.value && !!rendered.value) // 打印：查询中、或屏幕上没有成功的预览时不可用

/** 匿名请求：提示「链接已失效」时先换一次新令牌再重试一次；换不到则由分享页切到失效状态 */
async function withShareToken<T>(request: (token: string) => Promise<T>): Promise<T> {
  try {
    return await request(props.shareToken)
  } catch (error: any) {
    if (!props.refreshToken || !/失效/.test(error?.message || '')) {
      throw error
    }
    const token = await props.refreshToken()
    return await request(token)
  }
}

/** 解析 JSON 对象文本；不是对象或解析失败时返回 fallback */
function parseJson<T>(text: string | undefined, fallback: T): T {
  try {
    const value = text ? JSON.parse(text) : null
    return value && typeof value === 'object' ? value : fallback
  } catch {
    return fallback
  }
}

/** 按 setParamObject 渲染查询表单：分组为 null 时同 Excel 查看器，当作没有参数的空分组 */
function renderForm() {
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
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  return value === undefined ? '' : value
}

/** 查询：按表单里的参数重新预览；预览、导出进行中时不改查询参数（防重入，见 preview） */
function searchPreview() {
  if (loading.value || exporting.value) {
    return
  }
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
function buildUrlSetParam(declared: Record<string, Record<string, any> | null>) {
  const urlValue = (key: string) => {
    if (key === 'reportCode') {
      return undefined
    }
    const value = route.query[key]
    if (value == null) {
      return undefined
    }
    return Array.isArray(value) ? value.filter((item) => item != null).join(',') : value
  }
  let hit = false
  const setParam = Object.fromEntries(
    Object.entries(declared).map(([setCode, params]) => {
      if (!params) {
        return [setCode, params]
      }
      const merged = { ...params }
      for (const paramName of Object.keys(params)) {
        const value = urlValue(setCode + '.' + paramName) ?? urlValue(paramName)
        if (value === undefined) {
          continue
        }
        merged[paramName] = value
        hit = true
      }
      return [setCode, merged]
    })
  )
  return hit ? setParam : null
}

/** 销毁当前的只读查看并移除挂载节点 */
function destroyView() {
  const current = viewHandle
  viewHandle = null
  if (current) {
    Promise.resolve()
      .then(() => current.dispose())
      .catch((error) => console.warn('[AjPdfViewer] 销毁只读查看失败', error))
  }
  viewElement?.remove()
  viewElement = null
}

/**
 * 用资源包 pdf 入口的只读查看（mountPdf 的 view 模式）显示这份 PDF，换掉上一版
 *
 * @return 不可用的原因（资源包加载、挂载失败）；为空表示已显示
 */
async function showInView(blob: Blob): Promise<string> {
  destroyView()
  try {
    const runtime = await loadUniverPdfView()
    if (unmounted || !containerRef.value) {
      return ''
    }
    // 挂到新的子节点上；挂载失败时移除节点
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    let created: AjPdfViewHandle
    try {
      created = await runtime.mountPdf(element, { mode: 'view', pdf: blob })
    } catch (error) {
      element.remove()
      throw error
    }
    // 挂载期间已离开页面：卸载时的销毁拿不到这个实例，在这里销毁
    if (unmounted) {
      Promise.resolve()
        .then(() => created.dispose())
        .catch(() => {})
      element.remove()
      return ''
    }
    viewHandle = created
    viewElement = element
    return ''
  } catch (error: any) {
    console.error('[AjPdfViewer] 只读查看不可用，改用浏览器自带的 PDF 查看', error)
    return error?.message || String(error)
  }
}

/** 换成新的一版预览：新的对象地址；旧地址等画面换掉后释放 */
function setRendered(
  blob: Blob,
  setParam: Record<string, Record<string, any> | null>,
  fallback: string
) {
  const previous = rendered.value
  rendered.value = { blob, url: URL.createObjectURL(blob), setParam, fallback }
  previewError.value = ''
  if (previous) {
    nextTick(() => URL.revokeObjectURL(previous.url))
  }
}

/**
 * 预览失败：清掉屏幕上的上一版（销毁只读查看、移除打印 iframe、释放对象地址），在空白处显示原因，
 * 不改用服务端生成；浏览器处理导出因此不可用，服务端处理导出照常可选
 *
 * @param notify 是否另弹出提示（管理端接口错误宿主已提示）
 */
function failPreview(text: string, notify: boolean) {
  destroyView()
  removePrintFrame()
  const previous = rendered.value
  rendered.value = null
  if (previous) {
    nextTick(() => URL.revokeObjectURL(previous.url))
  }
  if (notify) {
    message.error(text)
  }
  previewError.value = text
  return false
}

let browserRuntime: UniverPdfRuntime | null = null // 生成 PDF 用的 pdf 入口：只记成功的加载，失败时下次预览重试

/**
 * 预览：
 * 1. 已填快照：预览接口按查询参数取数填好（后台为已填快照，匿名为公开快照）；
 * 2. 生成：io.encodePdf 只用 resolveAjPdfFonts 的字体，字体地址无效、下载失败、不可用、缺字、超出范围都报错；
 * 3. 只读查看显示这同一份字节，打印、浏览器处理导出也用它。
 * 任一步失败都清掉画面、显示原因（见 failPreview）
 *
 * @return 是否预览成功
 */
async function render() {
  // 1. 已填快照
  let data: AjShareDocumentRespVO | null
  try {
    data = props.shareToken
      ? await withShareToken((token) => previewShareDocument(token, { setParam: setParamText }))
      : await previewDocument({
          reportCode: currentReportCode.value,
          setParam: setParamText
        })
  } catch (error: any) {
    // 管理端接口错误宿主已提示；匿名接口的错误在这里提示
    return failPreview(
      '预览失败：' + (error?.message || error),
      !!props.shareToken && error instanceof Error
    )
  }
  if (unmounted) {
    return false
  }
  if (!data) {
    message.warning('报表还没有保存过内容')
    return failPreview('报表还没有保存过内容', false)
  }
  if (data.reportType !== AJ_REPORT_TYPE.PDF) {
    return failPreview('报表不存在或不是 PDF 报表', true)
  }
  // 匿名预览不返回查询参数，没有查询表单，按库里保存的默认值取数（服务端导出回传空对象）
  const setParam = data.setParam !== undefined ? parseJson(data.setParam, {}) : {}
  if (data.setParam !== undefined) {
    setParamObject = setParam
    renderForm()
  }
  // 2. 在浏览器生成
  const warnings: AjPdfRenderWarning[] = []
  let blob: Blob
  try {
    if (!data.content) {
      throw new Error('预览没有返回已填快照')
    }
    const snapshot = parsePdfSnapshot(data.content)!
    if (!browserRuntime) {
      browserRuntime = await loadAjPdfBrowserRuntime()
    }
    const runtime = browserRuntime
    fontLabel.value = ''
    const { fonts, label } = await resolveAjPdfFonts(runtime)
    if (unmounted) {
      return false
    }
    fontLabel.value = '中文字体：' + label
    let bytes: Uint8Array
    try {
      bytes = await runtime.io.encodePdf(snapshot, {
        validator: ajPdfBrowserRenderValidator,
        stripSampleDataWhenNoData: true,
        render: buildAjPdfRenderOptions(fonts, (warning) => warnings.push(warning))
      })
    } catch (error) {
      throw new Error(describeAjPdfRenderError(error))
    }
    blob = toPdfBlob(bytes, '浏览器生成的结果')
  } catch (error: any) {
    if (unmounted) {
      return false
    }
    return failPreview('浏览器生成失败：' + (error?.message || error), true)
  }
  if (unmounted) {
    return false
  }
  // 3. 只读查看显示这份 PDF；不可用时改由浏览器自带的 PDF 查看显示同一份
  const fallback = await showInView(blob)
  if (unmounted) {
    return false
  }
  setRendered(blob, setParam, fallback)
  if (warnings.length) {
    const texts = [...new Set(warnings.map((warning) => warning.message))]
    message.warning(
      `浏览器生成提示：${texts.slice(0, 3).join('；')}${texts.length > 3 ? ' 等' : ''}`
    )
  }
  return true
}

/**
 * 预览（见 render）；上一次预览未结束、导出进行中时不开始（不改查询参数，也不换掉导出所用的这一版）
 *
 * @return 是否预览成功
 */
async function preview() {
  if (loading.value || exporting.value) {
    return false
  }
  loading.value = true
  try {
    return await render()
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
async function loadTemplate(mergeUrl: boolean) {
  if (props.shareToken) {
    return false
  }
  let detail: AjDocumentDesignRespVO | null
  try {
    detail = await getDocumentDesign(currentReportCode.value)
  } catch {
    // 接口错误宿主已提示；读不到模板时照常按保存的默认值预览
    return false
  }
  if (!detail || detail.reportType !== AJ_REPORT_TYPE.PDF) {
    return false
  }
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
async function loadInitial() {
  const templateLoaded =
    !props.shareToken &&
    Object.keys(route.query).some((key) => key !== 'reportCode') &&
    (await loadTemplate(true))
  if (await preview()) {
    return
  }
  if ((templateLoaded || (await loadTemplate(false))) && paramGroups.value.length) {
    collapsed.value = false
  }
}

/** 导出文件名 */
function exportFileName() {
  return (currentReportCode.value || props.fileName || 'report') + '.pdf'
}

/**
 * 导出 PDF，失败时明确提示，不自动换另一种方式：
 * - 浏览器处理：保存屏幕上这一份（同一份字节），不重新请求、不重新生成；没有时不下载任何文件；
 * - 服务端处理：按屏幕上这一版的查询参数重新取数生成；预览失败（屏幕上没有）时按最近一次提交的查询参数
 */
async function handleExport(mode: string) {
  // 防重入：导出进行中、预览（查询、换令牌重试）进行中时不导出，不拿正在被换掉的旧字节或旧参数
  if (exporting.value || loading.value) {
    return
  }
  exporting.value = true
  try {
    let blob: Blob
    const current = rendered.value
    if (mode === IO_MODE.BROWSER) {
      if (!current) {
        throw new Error('屏幕上没有预览，没有可下载的文件')
      }
      blob = current.blob
    } else {
      const data = { setParam: current ? JSON.stringify(current.setParam) : setParamText }
      blob = props.shareToken
        ? await withShareToken((token) => exportShareDocument(token, data))
        : await exportDocument({ reportCode: currentReportCode.value, ...data })
    }
    // 导出期间已离开页面：不再下载
    if (unmounted) {
      return
    }
    download.file(blob, exportFileName(), PDF_MIME_TYPE)
  } catch (error: any) {
    // 管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
    if (error instanceof Error && (props.shareToken || !(error as any).isAxiosError)) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服务端处理' : ''
      message.error(`导出失败：${error.message}${tip}`)
    }
  } finally {
    exporting.value = false
  }
}

/** 移除打印用的 iframe */
function removePrintFrame() {
  printFrame?.remove()
  printFrame = null
}

/**
 * 打印：屏幕上这一份 PDF 载入隐藏 iframe 后打开浏览器的打印预览，不重新请求；
 * 浏览器不允许在 iframe 里打印 PDF 时，改为新窗口打开，由用户在 PDF 查看器里打印（同 Word 查看器）
 */
function handlePrint() {
  const current = rendered.value
  // 预览进行中不打印：屏幕上这一版正被换掉
  if (!current || loading.value) {
    return
  }
  removePrintFrame()
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.onload = () => {
    try {
      frame.contentWindow!.focus()
      frame.contentWindow!.print()
    } catch {
      // 未传 noopener，返回 null 即新窗口被浏览器拦截
      if (!window.open(current.url, '_blank')) {
        message.warning('浏览器阻止了新窗口，请允许弹出窗口后重试')
      }
    }
  }
  frame.src = current.url
  document.body.appendChild(frame)
  printFrame = frame
}

/** 初始化 */
onMounted(() => {
  if (!hasViewPermission.value) {
    return
  }
  loadInitial()
})

/** 离开页面：销毁只读查看、移除打印 iframe，释放这一版 PDF 的对象地址 */
onBeforeUnmount(() => {
  unmounted = true
  destroyView()
  removePrintFrame()
  if (rendered.value) {
    URL.revokeObjectURL(rendered.value.url)
  }
})
</script>

<template>
  <div
    class="w-full flex flex-col overflow-hidden bg-white"
    :class="embedded ? 'h-full' : 'h-100vh'"
  >
    <el-result
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有查看该 PDF 报表的权限（${AJ_PERMISSION.DOCUMENT.query}），请联系管理员`"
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
        <!-- 导出 PDF：浏览器处理保存屏幕上这一份；服务端处理按当前查询条件重新取数生成 -->
        <el-dropdown
          v-if="canExport"
          trigger="click"
          :disabled="exporting || loading"
          @command="handleExport"
        >
          <el-button class="mr-16px !text-[#444]" link :loading="exporting" :disabled="loading">
            <Icon icon="ep:download" class="mr-4px" />导出PDF
            <Icon icon="ep:arrow-down" class="ml-2px" />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="IO_MODE.BROWSER" :disabled="!rendered">
                浏览器处理：保存屏幕上的预览（同一份浏览器生成的 PDF）
              </el-dropdown-item>
              <el-dropdown-item :command="IO_MODE.SERVER">
                服务端处理：按当前查询条件重新取数，由服务端生成
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <!-- 打印：打印屏幕上这一份 PDF（隐藏 iframe），不重新请求 -->
        <el-button
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <Icon icon="ep:printer" class="mr-4px" />打印
        </el-button>
        <span class="ml-auto truncate text-12px text-[#909399]" :title="fontLabel">
          只读预览 · 浏览器生成
        </span>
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
            <el-button
              class="w-full"
              :loading="loading"
              :disabled="exporting"
              @click="searchPreview"
            >
              查询
            </el-button>
          </el-form>
        </div>
        <!-- 浏览器生成的 PDF：资源包 pdf 入口的只读查看；不可用时退回浏览器自带的 PDF 查看（对象地址，换版或离开页面时释放） -->
        <div
          v-loading="loading"
          class="relative min-w-0 flex-auto bg-[#f5f7fa]"
          :data-render-source="rendered ? 'browser' : ''"
        >
          <div v-show="!rendered?.fallback" ref="containerRef" class="wh-full"></div>
          <div v-if="rendered?.fallback" class="absolute inset-0 flex flex-col">
            <el-alert
              class="flex-none"
              type="warning"
              show-icon
              :closable="false"
              :title="`报表组件不可用，已改用浏览器自带的 PDF 查看：${rendered.fallback}`"
            />
            <iframe
              :key="rendered.url"
              class="block min-h-0 w-full flex-auto border-0"
              :src="rendered.url"
              :title="fileName || currentReportCode || 'PDF'"
            ></iframe>
          </div>
          <el-empty
            v-else-if="!rendered && !loading"
            class="absolute inset-0"
            :description="previewError || '暂无预览'"
          />
        </div>
      </div>
    </template>
  </div>
</template>
