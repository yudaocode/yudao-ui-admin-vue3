<!-- 打印模板样例预览：样例 JSON（只在本页内存）→ 预览 → 浏览器打印 / 下载 PDF -->
<template>
  <div class="aj-print-preview-page">
    <div class="aj-print-preview-page__toolbar">
      <div class="aj-print-preview-page__title">
        <Icon icon="ep:printer" class="mr-6px" />
        <span>{{ template ? `${template.name}（${template.code}）` : '打印模板预览' }}</span>
      </div>
      <div class="flex items-center gap-8px">
        <el-button :disabled="!content" :loading="previewLoading" type="primary" @click="handlePreview">
          <Icon icon="ep:refresh" class="mr-5px" /> 按样例预览
        </el-button>
        <el-button :disabled="!rendered || previewLoading" @click="handlePrint">
          <Icon icon="ep:printer" class="mr-5px" /> 浏览器打印
        </el-button>
        <el-button :disabled="!rendered || previewLoading" :loading="pdfLoading" @click="handleDownloadPdf">
          <Icon icon="ep:download" class="mr-5px" /> 下载 PDF
        </el-button>
      </div>
    </div>
    <div class="aj-print-preview-page__body">
      <div class="aj-print-preview-page__side">
        <el-alert
          v-if="loadError"
          type="error"
          :title="loadError"
          :closable="false"
          show-icon
          class="mb-12px"
        />
        <template v-if="template">
          <div class="side-label">
            样例 JSON（对象为单份，对象数组为批量；只在本页使用，不保存、不发后端）
          </div>
          <!-- 预览渲染、PDF 生成期间暂时禁用编辑：进行中的任务不能被中途取消，避免改了样例后旧任务结束时误解锁 -->
          <el-input
            v-model="sampleText"
            type="textarea"
            :rows="12"
            :disabled="previewLoading || pdfLoading"
            @input="clearPreview"
          />
          <div class="side-label">样例数据</div>
          <div class="side-value">{{ rowSummary || '-' }}</div>
          <div class="side-label">页数</div>
          <div class="side-value">{{ state?.pageCount ?? '-' }}</div>
          <div class="side-tip">
            预览、打印、下载 PDF 用同一份样例数据，不向后端取数。浏览器打印无法得知用户是否真的打印；
            下载的 PDF 是栅格图片，文字不可选。
          </div>
        </template>
      </div>
      <div class="aj-print-preview-page__canvas">
        <PrintPreview
          v-if="content && data"
          ref="previewRef"
          :key="renderKey"
          :content="content"
          :data="data"
          @rendered="handleRendered"
          @error="handleError"
        />
        <el-empty v-else description="编辑左侧样例 JSON 后点击「按样例预览」" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import * as PrintApi from '@/api/report/ajreport/print'
import PrintPreview from '../components/PrintPreview.vue'
import { validatePrintContent, type PrintContent } from '../runtime/templateSafety'
import { parsePrintSample, summarizePrintSample, type PrintSampleData } from '../runtime/printSample'

/**
 * 打印模板的样例预览页（隐藏路由 /report/aj/print/preview?id=）：需要模板查询或设计权限。
 * 模板只有版式与绑定，数据用页面里的样例 JSON（不保存、不发后端）；运行时取部署配置，未配置时拒绝加载
 */
defineOptions({ name: 'ReportAjPrintPreview' })

const route = useRoute()
const message = useMessage()

const template = ref<PrintApi.AjPrintVO>()
const content = ref<PrintContent>()
const data = ref<PrintSampleData>()
const loadError = ref('')
const sampleText = ref('{}')
const previewLoading = ref(false)
const pdfLoading = ref(false)
const rendered = ref(false)
const renderKey = ref(0)
const state = ref<{ pageCount: number }>()
const previewRef = ref<InstanceType<typeof PrintPreview>>()

const rowSummary = computed(() => summarizePrintSample(data.value))

/** 样例变化或解析失败时清掉旧预览，避免打印、下载的不是当前样例 */
const clearPreview = () => {
  data.value = undefined
  rendered.value = false
  state.value = undefined
}

/** 加载模板 */
const loadTemplate = async () => {
  const id = Number(route.query.id)
  if (!id) {
    loadError.value = '缺少模板编号'
    return
  }
  try {
    const result = await PrintApi.getPrint(id)
    if (!result) {
      loadError.value = '打印模板不存在'
      return
    }
    template.value = result
    // 校验内容：不合法时在侧栏提示，不渲染
    content.value = validatePrintContent(JSON.parse(result.content || '{}'))
  } catch (error: any) {
    loadError.value = `模板内容无法预览：${error?.message || String(error)}`
  }
}

/** 按样例预览 */
const handlePreview = async () => {
  if (!template.value || !content.value || previewLoading.value || pdfLoading.value) return
  // 先清掉旧预览，样例不合法时提示原因
  clearPreview()
  let sample: PrintSampleData
  try {
    sample = parsePrintSample(sampleText.value)
  } catch (error: any) {
    message.error(error?.message || String(error))
    return
  }
  previewLoading.value = true
  try {
    data.value = sample
    renderKey.value++
    await nextTick()
    await previewRef.value?.render()
  } finally {
    previewLoading.value = false
  }
}

/** 渲染完成：记录页数，放开打印与下载 */
const handleRendered = (value: { pageCount: number }) => {
  state.value = value
  rendered.value = true
}

/** 渲染失败：错误由预览组件展示，这里只禁用打印与下载 */
const handleError = () => {
  rendered.value = false
}

/** 浏览器打印：未完成预览或上一次打印未结束时提示 */
const handlePrint = () => {
  if (!previewRef.value?.print()) message.warning('请先完成预览，或等待上一次打印结束')
}

/** 下载 PDF：点击时才加载 jspdf、canvg（PDF 专用宿主 iframe） */
const handleDownloadPdf = async () => {
  if (!previewRef.value || !template.value) return
  pdfLoading.value = true
  try {
    const result = await previewRef.value.downloadPdf(template.value.code)
    const failedCount = result?.failedImages?.length || 0
    if (failedCount > 0) {
      // 只提示数量，不展示图片地址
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

/** 初始化 */
onMounted(loadTemplate)
</script>

<style lang="scss" scoped>
// 整页两栏：左侧样例与统计、右侧预览，各自滚动
.aj-print-preview-page {
  display: flex;
  height: 100vh;
  flex-direction: column;
  background: var(--el-bg-color-page);

  &__toolbar {
    display: flex;
    height: 52px;
    padding: 0 16px;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-light);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    display: flex;
    font-size: 15px;
    font-weight: 600;
    align-items: center;
  }

  &__body {
    display: flex;
    min-height: 0;
    flex: 1;
  }

  &__side {
    width: 300px;
    padding: 12px 16px;
    overflow: auto;
    background: var(--el-bg-color);
    border-right: 1px solid var(--el-border-color-light);
  }

  &__canvas {
    min-width: 0;
    padding: 12px;
    flex: 1;
  }
}

.side-label {
  margin: 12px 0 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.side-value {
  font-size: 13px;
  word-break: break-all;
}

.side-tip {
  margin-top: 16px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}
</style>
