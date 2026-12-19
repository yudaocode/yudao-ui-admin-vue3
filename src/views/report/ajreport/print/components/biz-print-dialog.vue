<!-- 业务页「模板打印」弹窗：按业务绑定的模板编码读取模板 → 预览 → 浏览器打印 / 下载 PDF -->
<script lang="ts" setup>
import type { PrintContent } from '../runtime/template-safety'

import { isCancel } from 'axios'

import { getPrintByCode } from '@/api/report/ajreport/print'

import PrintPreview from './print-preview.vue'
import { validatePrintContent } from '../runtime/template-safety'

/**
 * 业务页「模板打印」弹窗：业务页传入已映射好的打印数据（只含允许打印的字段）与绑定的模板编码，本组件不取业务数据；
 * 打开即按编码读取模板并预览，读取失败按原错误展示，不换用其它模板
 */
defineOptions({ name: 'BizPrintDialog' })

defineProps<{
  title: string // 业务名称，用于弹窗标题
}>()

const message = useMessage()

const dialogVisible = ref(false)
const rows = ref<Record<string, any>[]>([]) // 打印行：业务页已映射好的数据
const templateCode = ref('') // 业务绑定的模板编码
const loadedCode = ref('') // 已读取到的模板编码，用作 PDF 文件名
const layoutLoading = ref(false)
const pdfLoading = ref(false)
const content = ref<PrintContent>() // 校验后的模板内容
const loadError = ref('') // 模板读取或校验失败的原因
const rendered = ref(false) // 是否已渲染完成：完成后才可打印、下载
const pageCount = ref<number>()
const renderKey = ref(0) // 每次预览重建预览组件
const previewRef = ref<InstanceType<typeof PrintPreview>>()
let previewController: AbortController | undefined // 当前模板请求：再次预览、重开、关闭时中止

const busy = computed(() => layoutLoading.value || pdfLoading.value) // 读取模板或生成 PDF 进行中：期间不再预览、打印

/** 清除当前预览：内容、页数、打印与下载状态 */
function clearPreview() {
  previewController?.abort()
  previewController = undefined
  layoutLoading.value = false
  content.value = undefined
  loadError.value = ''
  rendered.value = false
  pageCount.value = undefined
  loadedCode.value = ''
}

const previewData = computed(() => (rows.value.length === 1 ? rows.value[0] : rows.value)) // 单条传对象，多条传数组（每条一份，页码续排）
const emptyText = computed(() => (layoutLoading.value ? '正在读取打印模板…' : '打印模板未能预览'))

/**
 * 打开弹窗，并自动预览
 *
 * @param data 打印行
 * @param code 模板编码（打印模板列表里的模板编码）
 */
function open(data: Record<string, any> | Record<string, any>[], code: string) {
  const list = Array.isArray(data) ? data : [data]
  if (list.length === 0) {
    message.warning('没有可打印的数据')
    return
  }
  if (!code) {
    message.warning('未绑定打印模板')
    return
  }
  clearPreview()
  rows.value = list
  templateCode.value = code
  dialogVisible.value = true
  handlePreview()
}

/** 预览模板 */
async function handlePreview() {
  const code = templateCode.value
  if (!code || busy.value) {
    return
  }
  clearPreview()
  const controller = new AbortController()
  previewController = controller
  // 已再次预览、重开或关闭（请求被中止），丢弃结果
  const stale = () => controller.signal.aborted || !dialogVisible.value
  layoutLoading.value = true
  try {
    const result = await getPrintByCode(code, controller.signal)
    if (stale()) {
      return
    }
    if (!result) {
      loadError.value = '打印模板不存在'
      return
    }
    try {
      content.value = validatePrintContent(JSON.parse(result.content || '{}'))
    } catch (error: any) {
      loadError.value = `模板内容无法预览：${error?.message || String(error)}`
      return
    }
    loadedCode.value = result.code
    renderKey.value++
    await nextTick()
    if (stale()) {
      return
    }
    await previewRef.value?.render()
  } catch (error) {
    // 主动中止的请求静默结束，其余错误原样抛出
    if (!isCancel(error)) {
      throw error
    }
  } finally {
    // 只结束自己的加载状态，不影响之后发起的请求
    if (previewController === controller) {
      layoutLoading.value = false
    }
  }
}

/** 渲染完成：记录页数，放开打印与下载 */
function handleRendered(state: { pageCount: number }) {
  pageCount.value = state.pageCount
  rendered.value = true
}

/** 渲染失败：错误由预览组件展示，这里只禁用打印与下载 */
function handleError() {
  rendered.value = false
}

/** 浏览器打印：未完成预览或上一次打印未结束时提示 */
function handlePrint() {
  if (busy.value) {
    return
  }
  if (!previewRef.value?.print()) {
    message.warning('请先完成预览，或等待上一次打印结束')
  }
}

/** 下载 PDF：文件名为模板编码加时间戳；有图片未写进 PDF 时只提示数量 */
async function handleDownloadPdf() {
  if (!previewRef.value || busy.value || !rendered.value) {
    return
  }
  pdfLoading.value = true
  try {
    const result = await previewRef.value.downloadPdf(`${loadedCode.value}_${Date.now()}`)
    const failedCount = result?.failedImages?.length || 0
    if (failedCount > 0) {
      message.warning(`PDF 已生成，但有 ${failedCount} 张受信图片未能读取，未写进 PDF`)
    } else {
      message.success('PDF 已生成')
    }
  } catch (error: any) {
    message.error(`下载 PDF 失败：${error?.message || String(error)}`)
  } finally {
    pdfLoading.value = false
  }
}

/** 关闭后清理：预览组件随 v-if 卸载时回收宿主 iframe */
function reset() {
  rows.value = []
  templateCode.value = ''
  clearPreview()
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`模板打印 - ${title}`" width="960px" @closed="reset">
    <div class="biz-print__bar">
      <span class="biz-print__code">
        打印模板：<el-tag type="info">{{ templateCode }}</el-tag>
      </span>
      <el-button
        :disabled="!templateCode || pdfLoading"
        :loading="layoutLoading"
        @click="handlePreview"
      >
        <Icon icon="ep:refresh" class="mr-5px" /> 重新预览
      </el-button>
      <el-button :disabled="!rendered || busy" @click="handlePrint">
        <Icon icon="ep:printer" class="mr-5px" /> 浏览器打印
      </el-button>
      <el-button
        :disabled="!rendered || layoutLoading"
        :loading="pdfLoading"
        @click="handleDownloadPdf"
      >
        <Icon icon="ep:download" class="mr-5px" /> 下载 PDF
      </el-button>
      <span class="biz-print__summary">
        共
        {{ rows.length }}
        条<template v-if="pageCount !== undefined">，{{ pageCount }} 页</template>
      </span>
    </div>
    <el-alert
      v-if="loadError"
      type="error"
      :title="loadError"
      :closable="false"
      show-icon
      class="mb-8px"
    />
    <div class="biz-print__canvas">
      <PrintPreview
        v-if="dialogVisible && content"
        ref="previewRef"
        :key="renderKey"
        :content="content"
        :data="previewData"
        @rendered="handleRendered"
        @error="handleError"
      />
      <el-empty v-else :description="emptyText" />
    </div>
    <div class="biz-print__tip">
      按业务配置绑定的模板编码自动预览，更换模板请修改业务配置；预览、打印、下载 PDF
      用同一份数据。浏览器无法得知是否真的打印；PDF 为栅格图片。
    </div>
  </Dialog>
</template>

<style lang="scss" scoped>
.biz-print {
  &__bar {
    display: flex;
    margin-bottom: 8px;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  &__code {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  // 条数、页数靠右
  &__summary {
    margin-left: auto;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  // 固定高度的预览壳：预览组件撑满后在 iframe 内滚动
  &__canvas {
    height: 520px;
  }

  &__tip {
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
  }
}
</style>
