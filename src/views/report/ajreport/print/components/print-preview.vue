<script lang="ts" setup>
import type { HiprintCspMode } from '../runtime/hiprint-runtime'
import type { HiprintRuntimeSource } from '../runtime/manifest'

import { HiprintHost, HiprintRuntimeError } from '../runtime/hiprint-runtime'
import { getConfiguredHiprintRuntime } from '../runtime/manifest'
import { preparePrint } from '../runtime/template-safety'

/**
 * 打印模板的预览、浏览器打印与下载 PDF（模板管理样例预览与业务页共用）。
 * 运行时在组件内的宿主 iframe 里按需加载，渲染、打印都在 iframe 内完成；同一批先预览、后打印、下载 PDF，用同一份数据，不重新取数。
 * 运行时只取部署配置（VITE_AJREPORT_HIPRINT_BASE_URL），未配置时直接报错、不加载（fail-closed）。
 * 下载 PDF 只在调用 downloadPdf 时另建一个 PDF 专用宿主 iframe 加载 jspdf、canvg，用完即移除。
 * 不提供“已打印”状态：浏览器无法得知用户点了打印还是取消。
 */
defineOptions({ name: 'PrintPreview' })

const props = withDefaults(
  defineProps<{
    content: Record<string, any> // 模板内容（content 列的 JSON 对象）
    data: Record<string, any> | Record<string, any>[] // 单条传对象；批量传数组，每条一份，页码续排
    cspMode?: HiprintCspMode // 宿主 iframe 的 CSP 模式
    /**
     * 调用方明确信任的图片来源（http(s) origin，如独立部署的文件服务），加进宿主 iframe 的 img-src；
     * 默认空，只允许本站与 data:、blob:。不放宽 connect-src
     */
    imageOrigins?: string[]
  }>(),
  {
    cspMode: 'strict',
    imageOrigins: () => []
  }
)

interface PrintPreviewState {
  pageCount: number
  droppedKeys: string[]
  records: HiprintHost['records']
  violations: string[]
}

const emit = defineEmits<{
  rendered: [state: PrintPreviewState]
  error: [error: Error]
}>()

const hostRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')
let host: HiprintHost | null = null
let printTarget: { template: any; data: any } | null = null
let printing = false

/** 解析运行时来源：只取部署配置，未配置时抛错 */
function resolveRuntime(): HiprintRuntimeSource {
  return getConfiguredHiprintRuntime()
}

let hostImageOrigins = ''

/** 取宿主 iframe：CSP 模式、运行时来源或受信图片来源变化时重建，否则复用 */
function ensureHost() {
  const runtime = resolveRuntime()
  const imageOrigins = props.imageOrigins.join(' ')
  if (
    host &&
    (host.cspMode !== props.cspMode ||
      host.runtime.origin !== runtime.origin ||
      hostImageOrigins !== imageOrigins)
  ) {
    host.destroy()
    host = null
  }
  if (!host) {
    host = new HiprintHost(hostRef.value!, {
      runtime,
      cspMode: props.cspMode,
      imageOrigins: props.imageOrigins
    })
    hostImageOrigins = imageOrigins
  }
  return host
}

/** 加载运行时（失败可重试）并渲染预览 */
async function render() {
  loading.value = true
  errorMessage.value = ''
  printTarget = null
  try {
    // 加载运行时（宿主可复用）
    const current = ensureHost()
    const hiprint = await current.load(current.runtime.resources)
    // 生成模板 HTML 写入预览，并记下打印用的同一份模板与数据
    const prepared = preparePrint(props.content)
    const template = new hiprint.PrintTemplate({ template: current.adopt(prepared.template) })
    const data = current.adoptData(prepared.prepareData(props.data))
    const preview = current.previewElement
    const $ = current.window.jQuery
    $(preview).empty().append(template.getHtml(data))
    printTarget = { template, data }
    emit('rendered', {
      pageCount: preview.querySelectorAll('.hiprint-printPaper').length,
      droppedKeys: prepared.droppedKeys,
      records: [...current.records],
      violations: [...current.violations]
    })
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
    emit('error', error)
  } finally {
    loading.value = false
  }
}

/** 浏览器打印：用预览时的同一份数据；串行，防连点 */
function print() {
  if (!printTarget || printing) {
    return false
  }
  printing = true
  const reset = () => (printing = false)
  try {
    printTarget.template.print(printTarget.data, {}, { callback: reset })
  } catch (error) {
    reset()
    throw error
  }
  // 上游回调在调起打印后立即执行；兜底复位，避免打印 iframe 异常时一直锁住
  window.setTimeout(reset, 3000)
  return true
}

let pdfHost: HiprintHost | null = null

/** 下载 PDF：用预览时的同一份模板与数据，生成栅格 PDF（文字不可选） */
async function downloadPdf(fileName: string) {
  // 校验：必须先完成预览；同一时间只允许一个下载任务
  if (!printTarget) {
    throw new HiprintRuntimeError('请先完成预览，再下载 PDF')
  }
  if (pdfHost) {
    throw new HiprintRuntimeError('正在生成 PDF，请稍候')
  }
  // 准备 PDF 专用宿主 iframe：点击时才建，完成或失败后移除
  const runtime = resolveRuntime()
  const prepared = preparePrint(props.content)
  const container = document.createElement('div')
  container.dataset.ajHiprintPdf = 'true'
  // 离屏但保留尺寸：toPdf 要在 iframe 里实际排版后再截图
  container.style.cssText =
    'position:fixed;left:-20000px;top:0;width:1200px;height:900px;overflow:hidden;pointer-events:none'
  document.body.appendChild(container)
  pdfHost = new HiprintHost(container, {
    runtime,
    cspMode: props.cspMode,
    imageOrigins: props.imageOrigins
  })
  try {
    // 加载 jspdf、canvg 与插件
    const hiprint = await pdfHost.load(runtime.pdfResources)
    // 内联图片：先在 PDF 宿主里转成 data URL（上游栅格化用 XHR 取图，宿主 CSP 不放行连接）；读不到的列在 failedImages
    const preparedData = prepared.prepareData(props.data)
    const { images, failed: failedImages } = await pdfHost.inlineImages(
      prepared.imageSources(preparedData)
    )
    const inlined = prepared.replaceImages(preparedData, images)
    const template = new hiprint.PrintTemplate({ template: pdfHost.adopt(inlined.template) })
    const data = pdfHost.adoptData(inlined.data)
    // 生成 PDF：超时 2 分钟
    const blob: Blob = await new Promise((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new HiprintRuntimeError('生成 PDF 超时')),
        120000
      )
      try {
        template
          .toPdf(data, fileName, { isDownload: false, type: 'blob', bgcolor: '#fff' })
          .then((result: Blob) => {
            window.clearTimeout(timer)
            resolve(result)
          })
      } catch (error) {
        window.clearTimeout(timer)
        reject(error)
      }
    })
    // 在主文档触发下载
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    return {
      size: blob.size,
      records: [...pdfHost.records],
      violations: [...pdfHost.violations],
      failedImages
    }
  } finally {
    // 清理 PDF 宿主
    pdfHost?.destroy()
    pdfHost = null
    container.remove()
  }
}

/** 关闭宿主 iframe，回收运行时 */
function destroy() {
  host?.destroy()
  host = null
  printTarget = null
}

/** 宿主 iframe（验收脚本检查用） */
function getHost() {
  return host
}

/** 卸载 */
onBeforeUnmount(destroy)

defineExpose({ render, print, downloadPdf, destroy, getHost })
</script>

<template>
  <div class="aj-print-preview">
    <el-alert
      v-if="errorMessage"
      class="aj-print-preview__error"
      type="error"
      :title="errorMessage"
      :closable="false"
      show-icon
    >
      <el-button size="small" type="primary" plain @click="render">重试</el-button>
    </el-alert>
    <div ref="hostRef" v-loading="loading" class="aj-print-preview__host"></div>
  </div>
</template>

<style lang="scss" scoped>
.aj-print-preview {
  display: flex;
  height: 100%;
  min-height: 360px;
  flex-direction: column;

  &__error {
    margin-bottom: 8px;
  }

  &__host {
    flex: 1;
    min-height: 0;
    border: 1px solid var(--el-border-color-lighter);
  }
}
</style>
