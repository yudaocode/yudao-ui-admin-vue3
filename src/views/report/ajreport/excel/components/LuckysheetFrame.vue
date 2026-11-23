<template>
  <div v-loading="loading" class="aj-luckysheet-frame">
    <!-- 不加 sandbox：加了会变成不同源，宿主就无法直接调 iframe 里的 luckysheet 接口 -->
    <iframe
      v-if="srcdoc"
      ref="iframeRef"
      class="aj-luckysheet-frame__iframe"
      title="Excel 表格"
      referrerpolicy="no-referrer"
      :srcdoc="srcdoc"
      @load="handleLoad"
    ></iframe>
    <el-alert
      v-if="errorMessage"
      class="aj-luckysheet-frame__error"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * Luckysheet 隔离容器。
 *
 * Luckysheet 及其图表插件依赖 jQuery、Vue 2、Vuex、Element UI 2、ECharts 4，全是全局脚本和全局样式，
 * 所以整个放进同源 iframe 里运行（srcdoc，资源来自自托管的资源包），宿主通过 iframe.contentWindow 调用它的接口：
 * 宿主 window 上没有 luckysheet、Vue、$、jQuery、ELEMENT、echarts 等全局变量，宿主 document.head 里没有
 * 任何 <link>、<style>、<script>；组件卸载时销毁表格并移除 iframe，旧运行时随 iframe 一起回收。
 *
 * 资源根与宿主页面不同源（CDN 场景）时：srcdoc 文档仍与宿主同源，脚本样式以 crossorigin="anonymous" + integrity
 * 加载，CDN 必须返回 CORS 头（Access-Control-Allow-Origin）。Luckysheet 创建的深拷贝 Worker 用 data: URL，
 * 理论上与资源根是否同源无关，但跨源场景没有实际验证过。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  buildLuckysheetSrcdoc,
  loadLuckysheetManifest,
  resolveLuckysheetBaseUrl
} from './luckysheetAssets'

defineOptions({ name: 'AjLuckysheetFrame' })

const props = withDefaults(defineProps<{ timeout?: number }>(), { timeout: 60000 })
const emit = defineEmits<{
  (e: 'ready'): void
  (e: 'error', error: Error): void
}>()

/** iframe 内 window 上与本组件相关的部分（只在 iframe 里存在） */
type FrameWindow = Window &
  typeof globalThis & {
    luckysheet?: any
    LuckyExcel?: any
    __ajLoadErrors?: string[]
    __ajOnLoadError?: (url: string) => void
  }

const iframeRef = ref<HTMLIFrameElement>()
const srcdoc = ref('')
const loading = ref(true)
const errorMessage = ref('')

let frameError: Error | null = null
let isReady = false
let destroyed = false
let timer: ReturnType<typeof setTimeout> | undefined
let resolveReady: () => void = () => {}
let rejectReady: (error: Error) => void = () => {}
const readyPromise = new Promise<void>((resolve, reject) => {
  resolveReady = resolve
  rejectReady = reject
})
// 外部不调 ready() 时不触发未处理的 Promise 拒绝；错误已通过 emit('error') 与界面提示给出
readyPromise.catch(() => {})

const fail = (message: string) => {
  if (destroyed || frameError) return
  frameError = new Error(message)
  errorMessage.value = message
  loading.value = false
  clearTimeout(timer)
  rejectReady(frameError)
  emit('error', frameError)
}

const getFrameWindow = (): FrameWindow | null =>
  (iframeRef.value?.contentWindow as FrameWindow | null) ?? null

/** iframe 加载完成：确认脚本都执行成功（完整性校验失败的脚本不会执行） */
const handleLoad = () => {
  if (destroyed || isReady || frameError) return
  const win = getFrameWindow()
  if (!win) return
  const failed = win.__ajLoadErrors ?? []
  if (failed.length > 0) {
    fail(`Excel 组件资源加载失败（可能是文件缺失或完整性校验未通过）：${failed.join('、')}`)
    return
  }
  if (!win.luckysheet || !win.LuckyExcel) {
    fail('Excel 组件资源加载失败：未能初始化表格运行环境，请检查资源目录与浏览器控制台')
    return
  }
  // 动态加载的图表插件依赖失败时，回调到这里
  win.__ajOnLoadError = (url: string) => {
    fail(`Excel 图表组件资源加载失败（可能是文件缺失或完整性校验未通过）：${url}`)
  }
  isReady = true
  loading.value = false
  clearTimeout(timer)
  resolveReady()
  emit('ready')
}

const init = async () => {
  timer = setTimeout(() => fail('Excel 组件加载超时，请检查网络或资源目录配置'), props.timeout)
  const baseUrl = resolveLuckysheetBaseUrl()
  try {
    const manifest = await loadLuckysheetManifest(baseUrl)
    if (destroyed) return
    srcdoc.value = buildLuckysheetSrcdoc({ baseUrl, manifest })
  } catch (error) {
    fail(`Excel 组件资源清单加载失败（${baseUrl}manifest.json）：${(error as Error).message}`)
  }
}

/** 把宿主里的数据转成 iframe 的 realm（jQuery 的 extend、instanceof 判断等跨 realm 不可靠），函数保持原样 */
const toFrameRealm = (win: FrameWindow, value: any): any => {
  if (typeof value === 'function' || value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) {
    const list = new win.Array()
    value.forEach((item) => list.push(toFrameRealm(win, item)))
    return list
  }
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) return value // File、Date 等原样透传
  const object = new win.Object()
  for (const key of Object.keys(value)) {
    object[key] = toFrameRealm(win, value[key])
  }
  return object
}

/** 把 iframe 里的数据转回宿主 realm（经 JSON），避免宿主持有 iframe 里的对象；转换失败时原样返回 */
const toHostRealm = <T = any,>(win: FrameWindow, value: any): T => {
  try {
    const text = win.JSON.stringify(value)
    return (text === undefined ? undefined : JSON.parse(text)) as T
  } catch {
    return value as T
  }
}

const requireWindow = (): FrameWindow & { luckysheet: any } => {
  const win = getFrameWindow()
  if (!win || !win.luckysheet || !isReady) {
    throw new Error('Excel 表格尚未就绪')
  }
  return win as FrameWindow & { luckysheet: any }
}

/** 等待 iframe 内的 Luckysheet 就绪 */
const ready = () => readyPromise

/** 创建表格。options.hook 里的回调函数直接传入；container 固定为 iframe 内的 luckysheet */
const create = async (options: Record<string, any>) => {
  await readyPromise
  const win = requireWindow()
  const frameOptions = toFrameRealm(win, { ...options, container: 'luckysheet' })
  win.luckysheet.create(frameOptions)
}

/** 销毁当前表格（忽略异常） */
const destroy = async () => {
  try {
    getFrameWindow()?.luckysheet?.destroy()
  } catch {
    // 忽略：表格可能尚未创建
  }
}

/** 取全部工作表（含 celldata、config 等，宿主 realm 的副本） */
const getAllSheets = async () => {
  await readyPromise
  const win = requireWindow()
  return toHostRealm<any[]>(win, win.luckysheet.getAllSheets())
}

/** 取 luckysheetfile（含每个工作表的二维 data，宿主 realm 的副本） */
const getluckysheetfile = async () => {
  await readyPromise
  const win = requireWindow()
  return toHostRealm<any[]>(win, win.luckysheet.getluckysheetfile())
}

/** 设置单元格的值；v 可以是字符串，也可以是 { auto: '1' } 这样的对象 */
const setCellValue = async (r: number, c: number, v: any) => {
  await readyPromise
  const win = requireWindow()
  return win.luckysheet.setCellValue(r, c, toFrameRealm(win, v))
}

/** 容器大小变化后重新计算表格大小 */
const resize = async () => {
  await readyPromise
  requireWindow().luckysheet.resize()
}

/** 把 xlsx 文件转成 Luckysheet 的数据；失败时 Promise 拒绝 */
const transformExcelToLucky = async (file: File) => {
  await readyPromise
  const win = requireWindow()
  if (!win.LuckyExcel) throw new Error('Excel 导入组件尚未就绪')
  // 文件内容读成 ArrayBuffer 后在 iframe 里重新构造 File，避免 JSZip 的 instanceof Blob 判断跨 realm 失败
  const buffer = await file.arrayBuffer()
  const frameFile = new win.File([buffer], file.name, { type: file.type })
  return new Promise<{ exportJson: any; luckysheetfile: any }>((resolve, reject) => {
    win.LuckyExcel.transformExcelToLucky(
      frameFile,
      (exportJson: any, luckysheetfile: any) =>
        resolve({
          exportJson: toHostRealm(win, exportJson),
          luckysheetfile: toHostRealm(win, luckysheetfile)
        }),
      (error: any) => reject(error instanceof Error ? error : new Error(String(error)))
    )
  })
}

/** iframe 的 window（拖拽落点计算等场景使用），未就绪时返回 null */
const getWindow = (): Window | null => getFrameWindow()

/** iframe 的 document，未就绪时返回 null */
const getDocument = (): Document | null => getFrameWindow()?.document ?? null

/** iframe 元素在宿主页面里的位置等信息 */
const getIframeElement = (): HTMLIFrameElement | null => iframeRef.value ?? null

defineExpose({
  ready,
  create,
  destroy,
  getAllSheets,
  getluckysheetfile,
  setCellValue,
  resize,
  transformExcelToLucky,
  getWindow,
  getDocument,
  getIframeElement
})

onMounted(init)

onBeforeUnmount(() => {
  destroyed = true
  clearTimeout(timer)
  const iframe = iframeRef.value
  try {
    ;(iframe?.contentWindow as FrameWindow | null)?.luckysheet?.destroy()
  } catch {
    // 忽略
  }
  if (iframe) {
    iframe.srcdoc = ''
    iframe.remove()
  }
  if (!isReady && !frameError) {
    rejectReady(new Error('Excel 表格已销毁'))
  }
})
// TODO @AI：代码风格，可以优化下么？
// TODO @芋艿：代码需要在评审下；
</script>

<style scoped lang="scss">
.aj-luckysheet-frame {
  position: relative;
  width: 100%;
  height: 100%;

  &__iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }

  &__error {
    position: absolute;
    top: 16px;
    right: 16px;
    left: 16px;
    width: auto;
  }
}
</style>
