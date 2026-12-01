<!--
 * @Descripttion:
 * @Author: qianlishi
 * @Date: 2021-3-19 10:23:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-1-26 11:04:24
 *
 * Excel 报表查看器（移植自 AJ-Report excelreport/viewer），也供匿名分享页复用：
 * 传入 shareToken 时不做权限检查，请求改走 /report/aj/share-access/excel-*，带 Aj-Share-Token，
 * 且不带登录令牌、401 不跳登录页。
 * 预览：服务端按报表编码与查询参数展开数据集，返回可直接渲染的工作簿快照（公式格只带重算值），浏览器只读显示，不取数、不重算。
 * 导出 xlsx / pdf / docx、打印：服务端按最近一次预览的查询参数重新生成，不提交当前表格内容；打印用的 PDF 与导出 PDF 同一份。
 !-->
<template>
  <div class="h-100vh w-full flex flex-col overflow-hidden bg-white">
    <el-result
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有查看该 Excel 报表的权限（${AJ_PERMISSION.EXCEL.query}），请联系管理员`"
    />
    <template v-else>
      <!-- 窄屏放不下时工具栏横向滚动，按钮不被截断 -->
      <div
        class="flex flex-[0_0_36px] items-center overflow-x-auto overflow-y-hidden border-b border-b-[#e8eaec] border-b-solid px-12px"
      >
        <!-- 隐藏行号列标时，侧边栏开关放在工具栏，不浮在表格左上角挡住 A1（上游跟进 UP-F04） -->
        <el-button v-if="headersHidden" class="mr-16px !text-[#444]" link @click="toggleSidebar">
          <Icon :icon="collapsed ? 'ep:d-arrow-right' : 'ep:d-arrow-left'" class="mr-4px" />
          查询条件
        </el-button>
        <el-button
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.EXCEL)"
        >
          <Icon icon="ep:download" class="mr-4px" />导出excel
        </el-button>
        <el-button
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.PDF)"
        >
          <Icon icon="ep:document" class="mr-4px" />导出pdf
        </el-button>
        <!-- 导出 Word：服务端把第一个工作表写成可编辑的 docx 表格，取数、权限同导出 Excel、PDF -->
        <el-button
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.WORD)"
        >
          <Icon icon="ep:tickets" class="mr-4px" />导出word
        </el-button>
        <!-- 打印：按查看设置的 A4 纸张方向生成 PDF（与导出 PDF 同一份），在浏览器打印预览里打印（上游跟进 UP-F03） -->
        <el-button
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          @click="handlePrint"
        >
          <Icon icon="ep:printer" class="mr-4px" />打印
        </el-button>
      </div>
      <div class="relative min-h-0 flex flex-auto">
        <!-- 侧边栏开关：收起时贴左边，展开时贴查询栏右侧；隐藏行号列标时改用工具栏的按钮 -->
        <div
          v-if="!headersHidden"
          class="absolute top-20px z-10 h-60px w-20px flex cursor-pointer items-center justify-center border border-[#e8eaec] border-l-0 rounded-r-4px border-solid bg-white text-[#909399] transition-all duration-200 ease-in-out -translate-y-1/2 hover:bg-[#f5f7fa] hover:text-[#409eff]"
          :class="collapsed ? 'left-0' : 'left-200px'"
          @click="toggleSidebar"
        >
          <Icon :icon="collapsed ? 'ep:d-arrow-right' : 'ep:d-arrow-left'" />
        </div>
        <!-- 查询栏 -->
        <div
          class="box-border rounded-4px bg-white text-14px transition-all duration-200 ease-in-out"
          :class="
            collapsed
              ? 'flex-[0_0_0px] w-0 overflow-hidden p-0'
              : 'flex-[0_0_200px] w-200px overflow-y-auto p-20px border-l border-l-[#e8eaec] border-l-solid shadow-[2px_0_8px_rgba(0,0,0,0.1)]'
          "
        >
          <el-form>
            <h2 class="text-14px leading-30px">表格查询</h2>
            <div v-for="(group, groupIndex) in paramGroups" :key="groupIndex + 'excel'">
              <h4 class="text-12px">{{ group.name }}</h4>
              <div
                v-for="(param, paramIndex) in group.children"
                :key="paramIndex + 'excel2'"
                class="mb-10px text-12px"
              >
                <!-- 按查看设置显示中文标签与控件（上游跟进 UP-F01）；没有设置时同旧报表：参数名 + 文本框 -->
                <label class="leading-20px">{{ param.config?.label || param.name }}：</label>
                <el-date-picker
                  v-if="
                    param.config?.type === AJ_EXCEL_PARAM_TYPE.DATE ||
                    param.config?.type === AJ_EXCEL_PARAM_TYPE.DATETIME
                  "
                  v-model="param.value"
                  class="!w-full"
                  :type="param.config.type"
                  :value-format="
                    param.config.type === AJ_EXCEL_PARAM_TYPE.DATE
                      ? 'YYYY-MM-DD'
                      : 'YYYY-MM-DD HH:mm:ss'
                  "
                />
                <el-select
                  v-else-if="
                    param.config?.type === AJ_EXCEL_PARAM_TYPE.SELECT && param.config.options
                  "
                  v-model="param.value"
                  class="!w-full"
                  :multiple="!!param.config.multiple"
                  clearable
                  filterable
                >
                  <el-option
                    v-for="option in param.config.options"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-input
                  v-else
                  v-model="param.value"
                  :type="param.config?.type === AJ_EXCEL_PARAM_TYPE.NUMBER ? 'number' : 'text'"
                />
              </div>
            </div>
            <el-button class="w-full" @click="searchPreview">查询</el-button>
          </el-form>
        </div>
        <div class="relative min-w-0 flex-auto">
          <UniverSheet ref="frameRef" />
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import * as ExcelApi from '@/api/report/ajreport/excel'
import * as ShareAccessApi from '@/api/report/ajreport/share/access'
import { AJ_EXCEL_EXPORT_TYPE, AJ_EXCEL_PARAM_TYPE, AJ_PERMISSION } from '../../utils/constants'
import UniverSheet from '../components/UniverSheet.vue'
import { getViewConfig, parseSnapshot, trimBlank } from '../components/viewConfig'

defineOptions({ name: 'AjExcelViewer' })

/** 导出 Word 的文件类型（docx） */
const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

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
  // 访问令牌被服务端判为失效（例如分享被延期后旧令牌作废）时，换取新令牌的方法；换不到会抛错
  refreshToken: {
    type: Function as PropType<() => Promise<string>>,
    default: null
  }
})

/** 查询表单的一组：数据集编码及其参数；config 是设计器「查看设置」里该参数的显示设置 */
interface ParamGroup {
  name: string
  children: { name: string; value: any; config?: ExcelApi.AjExcelParamConfig }[]
}

const route = useRoute()
const message = useMessage()

const frameRef = ref<InstanceType<typeof UniverSheet>>()
const paramGroups = ref<ParamGroup[]>([]) // 查询表单
const collapsed = ref(true) // 默认收起侧边栏
const headersHidden = ref(false) // 查看设置隐藏了行号列标：表格左上角没有行头可让，侧边栏开关放到工具栏
const exporting = ref(false)
// 最近一次预览返回的查询参数 { 数据集编码: { 参数名: 值 } }，导出时原样回传；保存的分组可能是 null
let setParamObject: Record<string, Record<string, any> | null> = {}
// 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
let setParamText = ''
// 打印用的隐藏 iframe 及其 PDF 地址：下次打印或离开页面时移除、释放
let printFrame: HTMLIFrameElement | null = null
let printUrl = ''
// 页面已离开：打印请求返回后不再创建 iframe 与 PDF 地址
let unmounted = false

const currentReportCode = computed(
  () => props.reportCode || (route.query.reportCode as string | undefined) || ''
)
// 分享场景由令牌决定报表，没有 reportCode，也要显示导出按钮
const canExport = computed(() => !!props.shareToken || !!currentReportCode.value)
const hasViewPermission = computed(
  () => !!props.shareToken || checkPermi([AJ_PERMISSION.EXCEL.query, AJ_PERMISSION.EXCEL.design])
)

/** 匿名请求：提示「链接已失效」时先换一次新令牌再重试一次（延期会让旧令牌作废）；换不到则由分享页切到失效状态 */
const withShareToken = async <T,>(request: (token: string) => Promise<T>): Promise<T> => {
  try {
    return await request(props.shareToken)
  } catch (error: any) {
    if (!props.refreshToken || !/失效/.test(error?.message || '')) throw error
    const token = await props.refreshToken()
    return await request(token)
  }
}

/** 切换侧边栏显示/隐藏；表格随容器大小自动调整 */
const toggleSidebar = () => {
  collapsed.value = !collapsed.value
}

/** 查询：按表单里的参数重新预览 */
const searchPreview = () => {
  const setParam = Object.fromEntries(
    paramGroups.value
      .filter((group) => group.name)
      .map((group) => [
        group.name,
        Object.fromEntries(group.children.map((param) => [param.name, toParamValue(param.value)]))
      ])
  )
  setParamText = JSON.stringify(setParam)
  // 每次都重新加载需要改成刷新
  // 说明：本轮有意保持与 AJ 一致，查询时销毁并重建表格（见 createSheet），不改成局部刷新
  preview()
}

/**
 * 表单值转成提交的参数值：多选用英文逗号拼接（与 SQL 的 in (${参数}) 配合）；undefined（清空的下拉）提交空串，保留参数键
 * （JSON 会丢掉 undefined 的键，回显后查询项消失）；null（模板已有的 NULL、清空的日期）原样提交，JSON 保留键，仍绑定 SQL NULL；其他原样
 */
const toParamValue = (value: any) => {
  if (Array.isArray(value)) return value.join(',')
  return value === undefined ? '' : value
}

/** 参数值转成表单值：显示为多选下拉时拆成数组；显示为下拉时转成字符串，与选项的值一致 */
const toFormValue = (value: any, config?: ExcelApi.AjExcelParamConfig) => {
  if (config?.type !== AJ_EXCEL_PARAM_TYPE.SELECT || !config.options || value == null) return value
  if (!config.multiple) return String(value)
  return String(value) === '' ? [] : String(value).split(',')
}

/** URL 查询参数里可能是报表参数的键：管理端的 reportCode 是报表编码，不当作参数 */
const isUrlParamKey = (key: string) => !!props.shareToken || key !== 'reportCode'

/**
 * URL 中的查询参数初值（上游跟进 UP-F02）：只取持久模板 setParam 已声明的参数，键为「数据集编码.参数名」或「参数名」（前者优先，
 * 后者对所有声明了该参数的数据集生效），同一个键出现多次时用英文逗号拼接，不丢值；未声明的键忽略，不进入取数。
 * 匿名分享时后端仍按数据集声明的参数过滤（AjDataSetServiceImpl#filterShareContext）
 *
 * @return 合并了 URL 初值的查询参数；URL 没有命中声明的参数时返回 null
 */
const buildUrlSetParam = () => {
  const urlValue = (key: string) => {
    if (!isUrlParamKey(key)) return undefined
    const value = route.query[key]
    if (value == null) return undefined
    return Array.isArray(value) ? value.filter((item) => item != null).join(',') : value
  }
  let hit = false
  const setParam = Object.fromEntries(
    Object.entries(setParamObject).map(([setCode, params]) => {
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

/** 按 setParamObject 与查看设置渲染查询表单：分组为 null 时同 AJ 的 for...in，当作没有参数的空分组 */
const renderForm = (viewConfig?: ExcelApi.AjExcelViewConfig) => {
  headersHidden.value = !!viewConfig?.hideHeaders
  paramGroups.value = Object.entries(setParamObject).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => {
      const config = viewConfig?.params?.[name]?.[paramName]
      return { name: paramName, value: toFormValue(value, config), config }
    })
  }))
}

/** 解析报表内容里的查看设置；内容为空或不是快照时没有设置 */
const parseViewConfig = (content?: string) => {
  try {
    return getViewConfig(parseSnapshot(content))
  } catch {
    return undefined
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

/**
 * 读取持久模板（查询参数的声明与默认值、查看设置），渲染查询表单：管理端用 get（查询或设计权限都可访问），匿名用分享令牌的详情。
 * 预览失败时（如模板默认值不可查询）用户仍可在表单里改参数重新查询
 *
 * @param mergeUrl 是否按已声明的参数合并 URL 初值，作为首次正式预览的查询参数
 * @return 是否读到了模板
 */
const loadTemplate = async (mergeUrl: boolean) => {
  let detail: { setParam?: string; content?: string } | null
  try {
    detail = props.shareToken
      ? await withShareToken((token) => ShareAccessApi.getShareExcel(token))
      : await ExcelApi.getExcel(currentReportCode.value)
  } catch {
    // 管理端接口错误宿主已提示；读不到模板时照常按保存的默认值预览
    return false
  }
  if (!detail) return false
  setParamObject = parseJson(detail.setParam, {})
  const urlSetParam = mergeUrl ? buildUrlSetParam() : null
  if (urlSetParam) {
    setParamObject = urlSetParam
    setParamText = JSON.stringify(urlSetParam)
  }
  renderForm(parseViewConfig(detail.content))
  return true
}

/**
 * 打开页面：URL 带了查询参数时，先读持久模板，按已声明的参数合并 URL 初值后再做首次正式预览（模板默认值不可查询时也能用 URL 的值）；
 * 首次预览失败且还没有表单时，读模板渲染表单，供修改参数后重查
 */
const loadInitial = async () => {
  const templateLoaded = Object.keys(route.query).some(isUrlParamKey) && (await loadTemplate(true))
  if (!(await preview()) && !templateLoaded) {
    await loadTemplate(false)
  }
}

/**
 * 预览：取数后渲染查询表单和表格
 *
 * @return 是否预览成功
 */
const preview = async () => {
  // 分享场景请求体只带查询参数；报表由令牌决定。渲染只用公开字段，管理端、匿名的预览结果都满足
  let data: ShareAccessApi.AjShareExcelVO | null
  try {
    data = props.shareToken
      ? await withShareToken((token) =>
          ShareAccessApi.previewShareExcel(token, { setParam: setParamText })
        )
      : await ExcelApi.previewExcel({ reportCode: currentReportCode.value, setParam: setParamText })
  } catch (error) {
    // 管理端接口错误宿主已提示；匿名接口的错误在这里提示
    if (props.shareToken && error instanceof Error) message.error(error.message)
    return false
  }
  if (!data) return false
  // 渲染查询表单：setParamObject 保留原值
  setParamObject = data.setParam ? JSON.parse(data.setParam) : {}
  let snapshot: Record<string, any> | null
  try {
    snapshot = parseSnapshot(data.content)
  } catch {
    message.error('报表内容格式不正确，无法显示')
    return false
  }
  const viewConfig = getViewConfig(snapshot)
  renderForm(viewConfig)
  await createSheet(snapshot, viewConfig)
  return true
}

/** 按最近一次预览的查询参数生成导出文件：服务端按保存的模板和查询参数生成，不提交当前表格的数据 */
const fetchExportFile = async (exportType: string) => {
  const data: ExcelApi.AjExcelExportReqVO = {
    reportCode: currentReportCode.value || undefined,
    setParam: JSON.stringify(setParamObject),
    exportType
  }
  return props.shareToken
    ? await withShareToken((token) => ShareAccessApi.exportShareExcel(token, data))
    : await ExcelApi.exportExcel(data)
}

/** 导出 Excel、PDF 或 Word */
const handleExport = async (exportType: string) => {
  const isPdf = exportType === AJ_EXCEL_EXPORT_TYPE.PDF
  const isWord = exportType === AJ_EXCEL_EXPORT_TYPE.WORD
  const fileName =
    (currentReportCode.value || props.fileName || 'report') +
    (isPdf ? '.pdf' : isWord ? '.docx' : '.xlsx')
  exporting.value = true
  try {
    const blob = await fetchExportFile(exportType)
    if (isPdf) {
      download.pdf(blob, fileName)
    } else if (isWord) {
      // download.word 的类型是 .doc 的 application/msword，docx 用自己的类型
      download.file(blob, fileName, DOCX_MIME_TYPE)
    } else {
      download.excel(blob, fileName)
    }
  } catch (error) {
    // 管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
    if (error instanceof Error) message.error(error.message)
  } finally {
    exporting.value = false
  }
}

/** 移除打印用的 iframe，释放 PDF 地址 */
const removePrintFrame = () => {
  printFrame?.remove()
  printFrame = null
  if (printUrl) URL.revokeObjectURL(printUrl)
  printUrl = ''
}

/**
 * 打印（上游跟进 UP-F03）：生成与导出 PDF 相同的文件（A4，纸张方向按查看设置，超出一页时分页），载入隐藏 iframe 后
 * 打开浏览器的打印预览；浏览器不允许在 iframe 里打印 PDF 时，改为新窗口打开，由用户在 PDF 查看器里打印
 */
const handlePrint = async () => {
  exporting.value = true
  try {
    const blob = await fetchExportFile(AJ_EXCEL_EXPORT_TYPE.PDF)
    // 生成 PDF 期间已离开页面：不再创建 iframe 与 PDF 地址
    if (unmounted) return
    removePrintFrame()
    printUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    const frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
    frame.onload = () => {
      try {
        frame.contentWindow!.focus()
        frame.contentWindow!.print()
      } catch {
        window.open(printUrl, '_blank')
      }
    }
    frame.src = printUrl
    document.body.appendChild(frame)
    printFrame = frame
  } catch (error) {
    // 管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
    if (error instanceof Error) message.error(error.message)
  } finally {
    exporting.value = false
  }
}

/**
 * 初始化表格（只读：不显示工具栏、公式栏，不可编辑；公式格显示服务端算好的值，浏览器里不重算）
 *
 * 查看设置（上游跟进 UP-F04）：hideHeaders 隐藏行号列标；hideBlank 把每个工作表收到有内容的行列（含只有样式的空白单元格、
 * 合并、图片、图表），只影响查看，导出仍是完整工作簿；都没有设置时同旧报表。
 * 图表按后端展开后的数据画、只读（上游 IB74GZ），见 UniverSheet
 */
const createSheet = async (
  snapshot: Record<string, any> | null,
  viewConfig?: ExcelApi.AjExcelViewConfig
) => {
  const data = snapshot && viewConfig?.hideBlank ? trimBlank(snapshot) : snapshot
  try {
    // 重新查询时先销毁旧表格再创建（create 内部处理）
    await frameRef.value!.create(data, { mode: 'view', hideHeaders: !!viewConfig?.hideHeaders })
  } catch (error) {
    // 加载失败时 UniverSheet 已在组件内给出提示
    console.error(error)
  }
}

onMounted(() => {
  if (hasViewPermission.value) {
    loadInitial()
  }
})

onBeforeUnmount(() => {
  unmounted = true
  removePrintFrame()
})
</script>
