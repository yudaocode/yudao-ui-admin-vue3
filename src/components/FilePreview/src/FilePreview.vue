<template>
  <div
    class="relative box-border w-full min-w-0 max-w-full overflow-hidden border border-solid border-[var(--el-border-color-lighter)] rounded-[var(--el-border-radius-base)] bg-[var(--el-fill-color-lighter)]"
    :style="{ height }"
  >
    <!-- viewer 挂载点：mountViewer 会在其上创建 Shadow DOM 并接管内容，不能放 Vue 子节点 -->
    <div ref="viewerRef" class="h-full w-full"></div>
    <!-- 引擎加载、出错、无地址时覆盖在挂载点上方；文档下载与解析进度由 viewer 自身展示 -->
    <div
      v-if="status !== 'loading' && status !== 'ready'"
      v-loading="status === 'engine'"
      class="absolute inset-0 flex items-center justify-center overflow-auto bg-[var(--el-fill-color-lighter)] p-16px"
      element-loading-background="transparent"
      :element-loading-text="messages.engineLoading"
    >
      <el-empty v-if="status === 'empty'" :description="messages.empty" :image-size="96" />
      <el-result
        v-else-if="status === 'unsupported'"
        icon="info"
        :sub-title="
          downloadable ? messages.unsupportedDownloadable : messages.unsupportedNoPermission
        "
        :title="messages.unsupportedTitle"
      />
      <el-result
        v-else-if="errorTitle"
        icon="warning"
        :sub-title="errorMessage"
        :title="errorTitle"
      >
        <template #extra>
          <el-button type="primary" @click="loadPreview">{{ messages.retry }}</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useAppStore } from '@/store/modules/app'
import { useLocaleStore } from '@/store/modules/locale'
import {
  FileViewerLoadError,
  loadFileViewerEngine,
  type FileViewerBeforeOperation,
  type FileViewerController,
  type FileViewerEngine,
  type FileViewerLoadErrorReason,
  type FileViewerOptions
} from './fileViewer'
import {
  describeErrorSafely,
  getFilePreviewMessages,
  resolveFileExtension,
  resolveFileName,
  type FilePreviewDownloadHandler
} from './utils'

defineOptions({ name: 'FilePreview' })

const props = withDefaults(
  defineProps<{
    url: string
    fileName?: string
    fileType?: string
    downloadable?: boolean
    /** 自定义下载：downloadable 为 true 时接管 viewer 的下载按钮，如 OA 下载前重新校验权限 */
    downloadHandler?: FilePreviewDownloadHandler
    height?: string
  }>(),
  {
    fileName: '',
    fileType: '',
    downloadable: false,
    downloadHandler: undefined,
    height: 'min(620px, 70vh)'
  }
)

/**
 * 预览状态
 * empty：没有文件地址；engine：加载预览引擎；loading：viewer 加载文档；ready：文档已加载；
 * engine-error：引擎加载或初始化失败；load-error：文件下载或解析失败；unsupported：受限场景下不提供在线预览
 */
type PreviewStatus =
  | 'empty'
  | 'engine'
  | 'loading'
  | 'ready'
  | 'engine-error'
  | 'load-error'
  | 'unsupported'

/** 引擎失败原因：入口脚本加载失败，或 mountViewer 初始化失败 */
type EngineErrorReason = FileViewerLoadErrorReason | 'init'

/** 受 downloadable 控制的操作：下载、打印、导出 HTML 都会产生文件副本 */
const RESTRICTED_OPERATIONS = new Set(['download', 'print', 'export-html'])

/**
 * 邮件（eml、msg、mbox）预览内的附件下载不受下载权限控制，
 * 受限预览（不可下载，或下载需由调用方重新校验）时不渲染，与原组件一样展示不支持在线预览；
 * 可直接下载的场景（如文件管理）仍可预览邮件
 */
const RESTRICTED_UNSUPPORTED_EXTENSIONS = new Set(['eml', 'msg', 'mbox'])

const appStore = useAppStore()
const localeStore = useLocaleStore()

const viewerRef = ref<HTMLDivElement>() // viewer 挂载点
const status = ref<PreviewStatus>(props.url ? 'engine' : 'empty') // 预览状态
const engineErrorReason = ref<EngineErrorReason>('network') // 引擎失败原因

const messages = computed(() => getFilePreviewMessages(localeStore.getCurrentLocale.lang))
const extension = computed(() => resolveFileExtension(props.fileName, props.fileType, props.url))
const fileName = computed(() => resolveFileName(extension.value, props.fileName, props.url))
/** 当前文件是否因受限预览而不渲染 */
const restrictedUnsupported = computed(
  () =>
    RESTRICTED_UNSUPPORTED_EXTENSIONS.has(extension.value) &&
    (!props.downloadable || !!props.downloadHandler)
)

const errorTitle = computed(() => {
  if (status.value === 'engine-error') return messages.value.engineErrorTitle
  if (status.value === 'load-error') return messages.value.loadErrorTitle
  return ''
})
const errorMessage = computed(() => {
  if (status.value === 'load-error') return messages.value.loadErrorMessage
  if (engineErrorReason.value === 'timeout') return messages.value.engineErrorTimeout
  if (engineErrorReason.value === 'invalid') return messages.value.engineErrorInvalid
  if (engineErrorReason.value === 'init') return messages.value.engineErrorInit
  return messages.value.engineErrorNetwork
})

/** 失败细节只写入开发控制台，并去掉其中的地址，页面上只展示友好提示 */
const logError = (title: string, error: unknown) => {
  console.error(`[FilePreview] ${title}`, describeErrorSafely(error))
}

/**
 * 操作前置校验：与 toolbar.permissions 一起兜底，始终读取最新的 downloadable 与 downloadHandler
 *
 * 有 downloadHandler 时由调用方完成下载（如重新查询权限后获取新地址），返回 false 阻止 viewer 下载内存中的副本
 */
const guardOperation: FileViewerBeforeOperation = async ({ operation }) => {
  if (!RESTRICTED_OPERATIONS.has(operation)) return true
  if (!props.downloadable) return false
  const downloadHandler = props.downloadHandler
  if (operation !== 'download' || !downloadHandler) return true
  try {
    await downloadHandler()
  } catch (error) {
    // 接口异常由调用方的请求拦截器提示，这里只记录并取消 viewer 下载
    logError('自定义下载失败', error)
  }
  return false
}

/** viewer 配置：主题、语言跟随项目设置；下载、打印、导出由 downloadable 显式控制 */
const viewerOptions = computed<FileViewerOptions>(() => {
  const allowed = props.downloadable
  return {
    theme: appStore.getIsDark ? 'dark' : 'light',
    locale: localeStore.getCurrentLocale.lang === 'en' ? 'en-US' : 'zh-CN',
    toolbar: {
      download: allowed,
      print: allowed,
      exportHtml: allowed,
      // 主题由项目设置决定，不在 viewer 内单独切换
      theme: false,
      // permissions 是硬性开关，同时拦截内置按钮和 controller API
      permissions: { download: allowed, print: allowed, 'export-html': allowed }
    },
    // 有自定义下载时，所有下载都要经过调用方校验，以下两个不经过或无法区分 download 钩子的入口一并关闭：
    // 压缩包条目下载只看 entryActions，不走 beforeOperation；CAD 图片导出以 download 操作走钩子，与原文件下载无法区分
    archive: { entryActions: { download: allowed && !props.downloadHandler } },
    cad: { showImageExport: allowed && !props.downloadHandler },
    // 只在顶层注册：viewer 会依次执行顶层与 toolbar 上的钩子，重复注册会导致自定义下载执行两次
    beforeOperation: guardOperation
  }
})

let controller: FileViewerController | null = null // 当前组件独占的 viewer 控制器
let requestId = 0 // 每次加载递增，用于丢弃过期的异步结果
let unmounted = false // 组件是否已卸载

/** 销毁 viewer：取消进行中的请求，卸载当前文档并释放 worker */
const destroyViewer = () => {
  const current = controller
  controller = null
  try {
    current?.destroy()
  } catch (error) {
    logError('销毁预览失败', error)
  }
}

/** 加载预览：首次调用时注入引擎脚本，之后复用；切换文件或卸载时丢弃旧结果 */
const loadPreview = async () => {
  const currentId = ++requestId
  const isStale = () => unmounted || currentId !== requestId
  if (!props.url) {
    destroyViewer()
    status.value = 'empty'
    return
  }
  // 受限预览不加载引擎；已加载的文档（如权限由允许变为受限）一并销毁，不只隐藏工具栏
  if (restrictedUnsupported.value) {
    destroyViewer()
    status.value = 'unsupported'
    return
  }

  if (!controller) {
    status.value = 'engine'
  }
  let engine: FileViewerEngine
  try {
    engine = await loadFileViewerEngine()
  } catch (error) {
    if (isStale()) return
    logError('预览组件加载失败', error)
    engineErrorReason.value = error instanceof FileViewerLoadError ? error.reason : 'network'
    status.value = 'engine-error'
    return
  }
  if (isStale() || !viewerRef.value) return

  if (!controller) {
    try {
      controller = engine.mountViewer(viewerRef.value, { options: viewerOptions.value })
    } catch (error) {
      logError('预览组件初始化失败', error)
      engineErrorReason.value = 'init'
      status.value = 'engine-error'
      return
    }
  }
  status.value = 'loading'
  try {
    // 同一个 controller 内部也会取消上一次未完成的加载
    await controller.load({
      url: props.url,
      filename: fileName.value,
      type: extension.value || undefined,
      options: viewerOptions.value
    })
    if (isStale()) return
    status.value = 'ready'
  } catch (error) {
    if (isStale()) return
    logError('文件加载失败', error)
    status.value = 'load-error'
  }
}

/**
 * 切换文件或受限状态变化时重新加载：变为受限时同步销毁已加载的文档
 * 须定义在下方配置 watch 之前，保证先于 controller.update 执行
 */
watch([() => props.url, fileName, extension, restrictedUnsupported], () => loadPreview())

/** 权限、主题、语言变化时更新 viewer 配置；同一文件只在渲染相关配置变化时由 viewer 重新渲染 */
watch(viewerOptions, async (options) => {
  if (!controller || (status.value !== 'loading' && status.value !== 'ready')) return
  const currentId = requestId
  try {
    await controller.update({ options })
  } catch (error) {
    if (unmounted || currentId !== requestId) return
    logError('文件加载失败', error)
    status.value = 'load-error'
  }
})

onMounted(() => loadPreview())

/** 卸载时销毁 viewer，不保留文档 */
onBeforeUnmount(() => {
  unmounted = true
  requestId++
  destroyViewer()
})
</script>
