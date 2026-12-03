<!-- 打印模板预览：关联数据集按查询参数取数，或样例 JSON（只在本页内存）→ 预览 → 浏览器打印 / 下载 PDF -->
<template>
  <div class="aj-print-preview-page">
    <div class="aj-print-preview-page__toolbar">
      <div class="aj-print-preview-page__title">
        <Icon icon="ep:printer" class="mr-6px" />
        <span>{{ template ? `${template.name}（${template.code}）` : '打印模板预览' }}</span>
      </div>
      <div class="flex items-center gap-8px">
        <el-button
          :disabled="!content || !dataSetReady"
          :loading="previewLoading"
          type="primary"
          @click="handlePreview"
        >
          <Icon icon="ep:refresh" class="mr-5px" />
          {{ source === SOURCE.DATA_SET ? '查询并预览' : '按样例预览' }}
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
          <!-- 数据来源：模板关联了数据集时默认按数据集取数，样例 JSON 试打照常可用 -->
          <el-radio-group
            v-if="template.setCode"
            v-model="source"
            size="small"
            :disabled="previewLoading || pdfLoading"
            @change="clearPreview"
          >
            <el-radio-button :value="SOURCE.DATA_SET">数据集</el-radio-button>
            <el-radio-button :value="SOURCE.SAMPLE">样例 JSON</el-radio-button>
          </el-radio-group>
          <template v-if="source === SOURCE.DATA_SET">
            <div class="side-label">数据集</div>
            <div class="side-value">
              {{ dataSet ? `${dataSet.name}（${dataSet.code}）` : template.setCode }}
            </div>
            <el-alert
              v-if="!dataSetLoading && !dataSet"
              type="warning"
              title="关联的数据集不存在（可能已删除），请在设计器里重新选择"
              :closable="false"
              show-icon
              class="mt-8px"
            />
            <template v-if="dataSetParams.length">
              <div class="side-label">查询条件</div>
              <el-form label-position="top" size="small" @submit.prevent>
                <el-form-item
                  v-for="param in dataSetParams"
                  :key="param.name"
                  :label="param.description ? `${param.name}（${param.description}）` : param.name"
                  :required="param.required"
                  class="!mb-8px"
                >
                  <el-input
                    v-model="param.value"
                    :disabled="previewLoading || pdfLoading"
                    @input="clearPreview"
                  />
                </el-form-item>
              </el-form>
            </template>
            <div class="side-label">打印方式</div>
            <el-radio-group
              v-model="dataSetMode"
              class="flex flex-col !items-start"
              :disabled="previewLoading || pdfLoading"
              @change="clearPreview"
            >
              <el-radio v-for="item in PRINT_DATA_SET_MODES" :key="item.value" :value="item.value">
                {{ item.label }}
              </el-radio>
            </el-radio-group>
          </template>
          <template v-else>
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
          </template>
          <div class="side-label">{{ source === SOURCE.DATA_SET ? '查询结果' : '样例数据' }}</div>
          <div class="side-value">{{ emptyResult ? '查询结果为空' : rowSummary || '-' }}</div>
          <div class="side-label">页数</div>
          <div class="side-value">{{ state?.pageCount ?? '-' }}</div>
          <div class="side-tip">
            {{
              source === SOURCE.DATA_SET
                ? '按模板已保存的数据集与左侧查询条件取数；预览、打印、下载 PDF 用同一次查询结果，改了条件需重新预览。'
                : '预览、打印、下载 PDF 用同一份样例数据，不向后端取数。'
            }}
            浏览器打印无法得知用户是否真的打印；下载的 PDF 是栅格图片，文字不可选。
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
        <el-empty
          v-else
          :description="
            source === SOURCE.DATA_SET
              ? emptyResult
                ? '查询结果为空，没有可打印的数据，请调整查询条件'
                : '填写左侧查询条件后点击「查询并预览」'
              : '编辑左侧样例 JSON 后点击「按样例预览」'
          "
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import * as PrintApi from '@/api/report/ajreport/print'
import type { AjDataSetByCodeVO } from '@/api/report/ajreport/dataset'
import PrintPreview from '../components/PrintPreview.vue'
import { validatePrintContent, type PrintContent } from '../runtime/templateSafety'
import { parsePrintSample, summarizePrintSample, type PrintSampleData } from '../runtime/printSample'
import {
  PRINT_DATA_SET_MODES,
  buildPrintDataSetData,
  type PrintDataSetMode
} from '../runtime/printDataSet'

/**
 * 打印模板的预览页（隐藏路由 /report/aj/print/preview?id=）：需要模板查询或设计权限。
 * 数据两种来源：模板关联了数据集时，按模板已保存的关联与页面上的查询条件由服务端取数（不能换数据集）；
 * 或页面里的样例 JSON（不保存、不发后端）。同一份数据交给 HiPrint 预览、打印、下载 PDF；运行时取部署配置，未配置时拒绝加载
 */
defineOptions({ name: 'ReportAjPrintPreview' })

/** 数据来源 */
const SOURCE = { DATA_SET: 'dataSet', SAMPLE: 'sample' } as const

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
const source = ref<(typeof SOURCE)[keyof typeof SOURCE]>(SOURCE.SAMPLE)
const dataSet = ref<AjDataSetByCodeVO | null>(null) // 模板关联的数据集：字段、查询参数
const dataSetLoading = ref(false)
const dataSetParams = ref<{ name: string; value: string; description?: string; required?: boolean }[]>([])
const dataSetMode = ref<PrintDataSetMode>('single')
const emptyResult = ref(false) // 上一次查询没有数据

const rowSummary = computed(() => summarizePrintSample(data.value))
/** 按数据集取数时需等数据集加载完且可用；样例 JSON 不受影响 */
const dataSetReady = computed(
  () => source.value !== SOURCE.DATA_SET || (!dataSetLoading.value && !!dataSet.value)
)

/** 样例、查询条件变化或解析失败时清掉旧预览，避免打印、下载的不是当前数据 */
const clearPreview = () => {
  data.value = undefined
  rendered.value = false
  state.value = undefined
  emptyResult.value = false
}

/** 加载模板关联的数据集：查询条件的默认值为数据集的示例值 */
const loadDataSet = async (id: number) => {
  dataSetLoading.value = true
  try {
    dataSet.value = (await PrintApi.getPrintDataSet(id)) || null
    dataSetParams.value = (dataSet.value?.dataSetParams || []).map((param) => ({
      name: param.name,
      value: param.sampleValue ?? '',
      description: param.description,
      required: param.required
    }))
  } catch {
    dataSet.value = null // 接口错误宿主已提示
  } finally {
    dataSetLoading.value = false
  }
}

/**
 * 按模板关联的数据集取数：数据集只由服务端按模板确定，这里只传查询条件；
 * 带上打开时的版本号，模板在别处被修改（如改绑数据集）后服务端拒绝，提示重新打开，不按旧版式取新数据
 */
const fetchDataSetData = async () => {
  const setCode = template.value!.setCode!
  const values = Object.fromEntries(dataSetParams.value.map((param) => [param.name, param.value]))
  const rows = await PrintApi.getPrintData({
    id: template.value!.id!,
    version: template.value!.version ?? 0,
    setParam: JSON.stringify({ [setCode]: values })
  })
  return buildPrintDataSetData(rows, dataSetMode.value)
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
    // 关联了数据集时默认按数据集取数
    if (result.setCode) {
      source.value = SOURCE.DATA_SET
      loadDataSet(id)
    }
    // 校验内容：不合法时在侧栏提示，不渲染
    content.value = validatePrintContent(JSON.parse(result.content || '{}'))
  } catch (error: any) {
    loadError.value = `模板内容无法预览：${error?.message || String(error)}`
  }
}

/** 预览：按数据集取数，或按样例 */
const handlePreview = async () => {
  if (!template.value || !content.value || previewLoading.value || pdfLoading.value) return
  if (!dataSetReady.value) return
  // 先清掉旧预览，样例不合法时提示原因
  clearPreview()
  let sample: PrintSampleData | undefined
  if (source.value === SOURCE.SAMPLE) {
    try {
      sample = parsePrintSample(sampleText.value)
    } catch (error: any) {
      message.error(error?.message || String(error))
      return
    }
  }
  previewLoading.value = true
  try {
    // 数据集：取数失败时接口错误宿主已提示；没有数据时不渲染，提示调整查询条件
    if (source.value === SOURCE.DATA_SET) {
      sample = await fetchDataSetData()
      if (!sample) {
        emptyResult.value = true
        message.warning('查询结果为空，没有可打印的数据')
        return
      }
    }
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
