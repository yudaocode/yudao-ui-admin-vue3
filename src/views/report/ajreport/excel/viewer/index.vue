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
      <div
        class="flex flex-[0_0_36px] items-center border-b border-b-[#e8eaec] border-b-solid px-12px"
      >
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
      </div>
      <div class="relative min-h-0 flex flex-auto">
        <!-- 侧边栏开关：收起时贴左边，展开时贴查询栏右侧 -->
        <div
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
                <label class="leading-20px">{{ param.name }}：</label>
                <el-input v-model="param.value" />
              </div>
            </div>
            <el-button class="w-full" @click="searchPreview">查询</el-button>
          </el-form>
        </div>
        <div class="relative min-w-0 flex-auto">
          <LuckysheetFrame ref="frameRef" />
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
import { AJ_EXCEL_EXPORT_TYPE, AJ_PERMISSION } from '../../utils/constants'
import LuckysheetFrame from '../components/LuckysheetFrame.vue'

defineOptions({ name: 'AjExcelViewer' })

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

/** 查询表单的一组：数据集编码及其参数 */
interface ParamGroup {
  name: string
  children: { name: string; value: any }[]
}

const route = useRoute()
const message = useMessage()

const frameRef = ref<InstanceType<typeof LuckysheetFrame>>()
const paramGroups = ref<ParamGroup[]>([]) // 查询表单
const collapsed = ref(true) // 默认收起侧边栏
const exporting = ref(false)
// 最近一次预览返回的查询参数 { 数据集编码: { 参数名: 值 } }，导出时原样回传；保存的分组可能是 null
let setParamObject: Record<string, Record<string, any> | null> = {}
// 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
let setParamText = ''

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

/** 切换侧边栏显示/隐藏 */
const toggleSidebar = () => {
  collapsed.value = !collapsed.value
  // 在状态变化后重新调整表格大小
  setTimeout(() => {
    frameRef.value?.resize().catch(() => {})
  }, 300)
}

/** 查询：按表单里的参数重新预览 */
const searchPreview = () => {
  const setParam = Object.fromEntries(
    paramGroups.value
      .filter((group) => group.name)
      .map((group) => [
        group.name,
        Object.fromEntries(group.children.map((param) => [param.name, param.value]))
      ])
  )
  setParamText = JSON.stringify(setParam)
  // 每次都重新加载需要改成刷新
  // 说明：本轮有意保持与 AJ 一致，查询时销毁并重建表格（见 createSheet），不改成局部刷新
  preview()
}

/** 预览：取数后渲染查询表单和表格 */
const preview = async () => {
  // 分享场景请求体只带查询参数；报表由令牌决定
  let data: ExcelApi.AjExcelVO | null
  try {
    data = props.shareToken
      ? await withShareToken((token) =>
          ShareAccessApi.previewShareExcel(token, { setParam: setParamText })
        )
      : await ExcelApi.previewExcel({ reportCode: currentReportCode.value, setParam: setParamText })
  } catch (error) {
    // 管理端接口错误宿主已提示；匿名接口的错误在这里提示
    if (props.shareToken && error instanceof Error) message.error(error.message)
    return
  }
  if (!data) return
  // 渲染查询表单：分组为 null 时同 AJ 的 for...in，当作没有参数的空分组；setParamObject 保留原值
  setParamObject = data.setParam ? JSON.parse(data.setParam) : {}
  paramGroups.value = Object.entries(setParamObject).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => ({
      name: paramName,
      value
    }))
  }))
  await createSheet(data.content ? JSON.parse(data.content) : [{}])
}

/** 导出 Excel 或 PDF：带上当前表格各行的单元格（含样式） */
const handleExport = async (exportType: string) => {
  const isPdf = exportType === AJ_EXCEL_EXPORT_TYPE.PDF
  const fileName =
    (currentReportCode.value || props.fileName || 'report') + (isPdf ? '.pdf' : '.xlsx')
  exporting.value = true
  try {
    const data: ExcelApi.AjExcelExportReqVO = {
      reportCode: currentReportCode.value || undefined,
      setParam: JSON.stringify(setParamObject),
      exportType,
      rowDatas: await getRowDatas()
    }
    const blob = props.shareToken
      ? await withShareToken((token) => ShareAccessApi.exportShareExcel(token, data))
      : await ExcelApi.exportExcel(data)
    if (isPdf) {
      download.pdf(blob, fileName)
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

/** 初始化表格（只读：不显示工具栏、信息栏、公式栏，不可编辑） */
const createSheet = async (sheetData: any[]) => {
  const options = {
    title: '', // 设定表格名称
    lang: 'zh', // 设定表格语言
    plugins: ['chart'],
    showtoolbar: false,
    showinfobar: false,
    sheetFormulaBar: false,
    allowEdit: false,
    enableAddRow: false,
    enableAddBackTop: false,
    data: sheetData
  }
  try {
    // 重新查询时先销毁旧表格再创建
    await frameRef.value!.destroy()
    await frameRef.value!.create(options)
  } catch (error) {
    // 加载失败时 LuckysheetFrame 已在组件内给出提示
    console.error(error)
  }
}

/** 当前表格各行的单元格（含样式）：行号 -> 行数据，多个工作表同一行号时后面的覆盖前面的（同源） */
const getRowDatas = async () => {
  const sheets = await frameRef.value!.getluckysheetfile() // 获取整个表格的数据
  const rowDatas: Record<string, any> = {}
  for (const sheet of sheets) {
    if (!sheet?.data) continue
    for (const rowIndex in sheet.data) {
      rowDatas[rowIndex] = sheet.data[rowIndex]
    }
  }
  return JSON.stringify(rowDatas)
}

onMounted(() => {
  if (hasViewPermission.value) {
    preview()
  }
})
</script>
