<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 *
 * Excel 报表设计器（移植自 AJ-Report excelreport/designer）。
 * Luckysheet 运行在 LuckysheetFrame 的同源 iframe 里，本页面只通过它暴露的方法操作表格。
 !-->
<template>
  <div
    class="box-border h-100vh w-full flex overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <el-result
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Excel 报表的设计权限（${AJ_PERMISSION.EXCEL.design}），请联系管理员`"
    />
    <template v-else>
      <!-- 左侧：数据集及字段，字段可拖进单元格 -->
      <div
        class="aj-excel-designer__datasets box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-r border-r-[#e8eaec] border-r-solid p-20px text-14px"
      >
        <div class="leading-30px">
          数据集管理
          <el-button class="ml-20px align-middle !text-16px" link @click="dataSetVisible = true">
            <Icon icon="ep:circle-plus" />
          </el-button>
        </div>
        <el-collapse v-model="activeNames">
          <el-collapse-item
            v-for="item in dataSet"
            :key="item.code"
            :title="item.unavailable ? item.name + '（已停用或不可选）' : item.name"
            :name="item.code"
          >
            <el-popconfirm :title="'确定删除' + item.name + '吗？'" @confirm="removeDataSet(item)">
              <template #reference>
                <el-button link class="absolute right-30px top-10px !text-[#333]">
                  <Icon icon="ep:close" />
                </el-button>
              </template>
            </el-popconfirm>
            <div v-if="item.unavailable" class="ml-10px text-12px leading-20px text-[#909399]">
              保存时保留该绑定，不能拖入新字段；不再需要时删除
            </div>
            <AjFieldDraggable
              v-else
              v-model="item.sampleFields"
              :sort="false"
              group="people"
              :item-key="(field: string) => field"
              class="ml-10px"
              @start="onDragStart(item.code, $event)"
              @end="onDragEnd"
            >
              <template #item="{ element }">
                <div class="relative m-0 block w-full cursor-pointer leading-30px">
                  <div class="px-10px hover:bg-[#f7fafd]">
                    <span>{{ element }}</span>
                  </div>
                </div>
              </template>
            </AjFieldDraggable>
          </el-collapse-item>
        </el-collapse>
      </div>

      <!-- 中间：工具栏与表格 -->
      <div class="relative min-w-0 flex-auto">
        <div class="aj-excel-designer__toolbar absolute left-3px top-5px z-100 flex items-center">
          <el-tooltip effect="dark" content="返回" placement="bottom-start">
            <el-button link @click="goBack">
              <Icon icon="ep:back" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="预览" placement="bottom-start">
            <el-button link @click="preview">
              <Icon icon="ep:view" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="保存" placement="bottom-start">
            <el-button link :loading="saving" @click="save">
              <Icon icon="ep:document-checked" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="查看设置" placement="bottom-start">
            <el-button link @click="openViewConfig">
              <Icon icon="ep:setting" />
            </el-button>
          </el-tooltip>
          <el-tooltip effect="dark" content="导入xlsx" placement="bottom-start">
            <el-button link @click="fileInputRef?.click()">
              <Icon icon="ep:upload" />
            </el-button>
          </el-tooltip>
          <input
            ref="fileInputRef"
            class="hidden"
            type="file"
            accept=".xlsx"
            @change="uploadExcel"
          />
        </div>
        <div class="absolute inset-x-0 bottom-0 top-45px">
          <LuckysheetFrame ref="frameRef" />
        </div>
      </div>

      <!-- 右侧：当前单元格配置 -->
      <div
        class="box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-l border-l-[#e8eaec] border-l-solid p-20px text-14px"
      >
        <el-tabs model-value="first">
          <el-tab-pane label="基础配置" name="first">
            <el-form :model="cellForm" label-width="70px">
              <el-form-item label="坐标">
                <el-input v-model="cellForm.coordinate" />
              </el-form-item>
              <el-form-item label="值">
                <el-input v-model="cellForm.value" />
              </el-form-item>
              <el-form-item v-if="cellForm.autoIsShow" label="自动扩展">
                <el-col :span="12">
                  <el-switch v-model="cellForm.auto" @change="handleAutoChange" />
                </el-col>
                <el-col :span="12">
                  <el-tooltip
                    effect="dark"
                    content="只针对静态数据的单元格，具体参考文档"
                    placement="top"
                  >
                    <Icon icon="ep:question-filled" />
                  </el-tooltip>
                </el-col>
              </el-form-item>
              <!-- 动态单元格的扩展方式（上游跟进 UP-F05）：横向扩展、分组（交叉表）、条件隐藏行 -->
              <template v-if="cellForm.dynamic">
                <el-form-item label="扩展方向">
                  <el-radio-group v-model="cellForm.expand" @change="handleExpandChange">
                    <el-radio value="v">纵向</el-radio>
                    <!-- 合并的动态单元格后端只支持纵向扩展、不分组，不允许选 -->
                    <el-radio value="h" :disabled="cellForm.merged && cellForm.expand !== 'h'">
                      横向
                    </el-radio>
                  </el-radio-group>
                </el-form-item>
                <el-form-item label="分组">
                  <el-col :span="12">
                    <el-switch
                      v-model="cellForm.group"
                      :disabled="cellForm.merged && !cellForm.group"
                      @change="handleGroupChange"
                    />
                  </el-col>
                  <el-col :span="12">
                    <el-tooltip
                      effect="dark"
                      content="相同的值只出一格；同一行左侧有纵向分组、或同一列上方有横向分组的单元格按分组汇总（数值求和），两者都有即交叉表"
                      placement="top"
                    >
                      <Icon icon="ep:question-filled" />
                    </el-tooltip>
                  </el-col>
                </el-form-item>
                <el-form-item v-if="cellForm.merged" label=" ">
                  <span class="text-12px text-[var(--el-text-color-secondary)]">
                    合并的单元格只支持纵向扩展、不分组
                  </span>
                </el-form-item>
                <el-form-item v-if="cellForm.expand !== 'h'" label="隐藏行">
                  <el-input
                    v-model="cellForm.hideIf"
                    placeholder="如 <0、=0、空"
                    clearable
                    @change="handleHideIfChange"
                  />
                </el-form-item>
              </template>
            </el-form>
          </el-tab-pane>
        </el-tabs>
      </div>

      <el-dialog v-model="dataSetVisible" title="数据集管理">
        <el-table
          :data="dataSetOptions"
          tooltip-effect="dark"
          class="w-full"
          max-height="60vh"
          @selection-change="(rows: DataSetApi.AjDataSetSimpleVO[]) => (dataSetSelection = rows)"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column label="数据集名称" width="120" prop="name" />
          <el-table-column prop="description" label="数据集描述" width="180" />
          <el-table-column prop="code" label="数据集编码" show-overflow-tooltip />
        </el-table>
        <template #footer>
          <el-button @click="dataSetVisible = false">取 消</el-button>
          <el-button type="primary" @click="addSelectedDataSets">确定 </el-button>
        </template>
      </el-dialog>

      <!-- 查看设置（上游跟进 UP-F01、UP-F03、UP-F04）：首次打开时才加载组件，确定后随“保存”写入报表 -->
      <ViewConfigDialog
        v-if="viewConfigLoaded"
        v-model="viewConfigVisible"
        :config="viewConfig"
        :data-sets="dataSet.filter((item) => !item.unavailable)"
        @confirm="(config: ExcelApi.AjExcelViewConfig) => (viewConfig = config)"
      />
    </template>
  </div>
</template>

<script lang="ts" setup>
// 不能叫 draggable：unplugin-vue-components 会把它解析成宿主 src/components/Draggable，覆盖这里的导入
import AjFieldDraggable from 'vuedraggable'
import { checkPermi } from '@/utils/permission'
import * as DataSetApi from '@/api/report/ajreport/dataset'
import * as ExcelApi from '@/api/report/ajreport/excel'
import { AJ_PERMISSION } from '../../utils/constants'
import LuckysheetFrame from '../components/LuckysheetFrame.vue'
import { getViewConfig, VIEW_CONFIG_KEY } from '../components/viewConfig'

const ViewConfigDialog = defineAsyncComponent(() => import('./ViewConfigDialog.vue'))

defineOptions({ name: 'AjExcelDesigner' })

const route = useRoute()
const router = useRouter()
const message = useMessage()

const hasDesignPermission = checkPermi([AJ_PERMISSION.EXCEL.design])
const reportCode = route.query.reportCode as string | undefined

const frameRef = ref<InstanceType<typeof LuckysheetFrame>>()
const fileInputRef = ref<HTMLInputElement>()
const saving = ref(false)
// 已保存内容的版本号：首次保存为空，保存时带回做乐观锁，保存成功后更新为返回的新版本号
let excelVersion: number | null = null
// 报表管理里的报表名称：显示为表格信息栏的标题（只读）。保存只提交工作表，标题不随表格保存，名称在报表管理里修改
let reportName = ''

const dataSetOptions = ref<DataSetApi.AjDataSetSimpleVO[]>([]) // 可选的数据集（仅开启的）
const dataSetVisible = ref(false) // 数据集选择弹窗
const dataSetSelection = ref<DataSetApi.AjDataSetSimpleVO[]>([])
/** 已加入的数据集；unavailable 表示已登记但不在可选列表（已停用或不可选），只保留绑定，不加载字段与参数 */
type BoundDataSet = DataSetApi.AjDataSetByCodeVO & { unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([]) // 已加入的数据集，含字段与参数
let savedSetParam: Record<string, any> = {} // 库里保存的查询参数：不可选的数据集保存时原样带回
const activeNames = ref<string[]>([])
// 查看设置：打开时从工作簿 JSON 取出（不交给 Luckysheet），保存时写回第一个工作表；没有设置时不写，同旧报表
const viewConfig = ref<ExcelApi.AjExcelViewConfig>({})
const viewConfigVisible = ref(false)
const viewConfigLoaded = ref(false) // 首次打开时才渲染（加载）弹窗组件，之后关闭时保留
// 当前正在拖拽的字段占位符，如 #{数据集编码.字段}；拖拽结束后清空
let draggableFieldLabel: string | null = null

/** 当前单元格的配置 */
const cellForm = reactive({
  coordinate: '',
  value: '',
  r: 0,
  c: 0,
  auto: false,
  autoIsShow: false,
  dynamic: false, // 是否动态单元格（含 #{ 占位符）
  merged: false, // 是否合并单元格（合并的动态单元格只支持纵向扩展、不分组）
  expand: 'v', // 扩展方向：v 纵向、h 横向
  group: false, // 是否分组
  hideIf: '' // 隐藏行条件
})

/** 导入 xlsx：转换成 Luckysheet 数据后重建表格 */
const uploadExcel = async (evt: Event) => {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) {
    message.error('没有文件被上传')
    return
  }
  // 清空 input，同一个文件可以再次选择
  input.value = ''
  if (file.name.split('.').pop() !== 'xlsx') {
    message.error('现在只支持上传xlsx文件')
    return
  }
  try {
    const { exportJson } = await frameRef.value!.transformExcelToLucky(file)
    if (!exportJson.sheets?.length) {
      message.error('读取 Excel 文件内容失败，目前不支持 xls 文件')
      return
    }
    await frameRef.value!.destroy()
    await createSheet(exportJson.sheets)
  } catch (error: any) {
    // 如果抛出任何错误，则处理错误
    message.error(error?.message ? error.message : String(error))
  }
}

/** 返回：有上一页时后退，否则回到 Excel 报表列表 */
const goBack = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/report/aj/excel')
  }
}

/** 加载已保存的设计：创建表格，再加入已引用且仍开启的数据集 */
const design = async () => {
  if (!reportCode) {
    message.error('缺少报表编码 reportCode')
    return
  }
  // 根据reportCode获取单条报表
  let data: ExcelApi.AjExcelVO | null
  try {
    data = await ExcelApi.getExcel(reportCode)
  } catch {
    // 请求失败时宿主已提示；不创建空表格，避免误保存覆盖
    return
  }
  excelVersion = data?.version ?? null
  reportName = data?.reportName ?? ''
  let sheetData: any[] = [{}]
  if (data?.content) {
    try {
      sheetData = JSON.parse(data.content)
    } catch {
      message.error('报表内容格式不正确，无法加载')
      return
    }
  }
  viewConfig.value = getViewConfig(sheetData) ?? {}
  await createSheet(
    sheetData.map((sheet) => {
      const copy = { ...sheet, name: sheet.name || 'Sheet1' }
      delete copy[VIEW_CONFIG_KEY]
      return copy
    })
  )
  savedSetParam = parseSetParam(data?.setParam)
  for (const code of data?.setCodes ?? []) {
    // 可选（开启）的数据集加载字段与参数；不在可选列表或加载失败的，保留绑定、标为不可选，不加载字段
    const available = dataSetOptions.value.some((option) => option.code === code)
    if (!available || !(await addDataSet(code))) {
      addUnavailableDataSet(code)
    }
  }
}

/** 解析库里保存的查询参数；不是 JSON 对象时按空处理 */
const parseSetParam = (setParam?: string) => {
  try {
    const value = setParam ? JSON.parse(setParam) : {}
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/** 加入已登记但不可选的数据集：只有编码，不能拖入新字段；保存时连同保存的查询参数原样带回 */
const addUnavailableDataSet = (code: string) => {
  if (dataSet.value.some((item) => item.code === code)) return
  dataSet.value.push({ code, name: code, type: '', unavailable: true })
  activeNames.value = [...activeNames.value, code]
}

/** 初始化表格：信息栏标题显示报表名称（导入 xlsx 后同样），只读 */
const createSheet = async (data: any[]) => {
  const options = {
    title: reportName, // 设定表格名称
    lang: 'zh', // 设定表格语言
    plugins: ['chart'],
    data,
    hook: {
      workbookCreateAfter: () => {
        frameRef.value?.setTitleReadonly()
      },
      // 字段从父页面拖进 iframe 里的单元格：Luckysheet 在 iframe 内自己的 #luckysheet-cell-main 上监听
      // dragover/drop，原生拖拽可以跨同源 iframe，所以仍由它触发 cellDragStop，不需要宿主重算落点
      cellDragStop: (_cell: any, position: { r: number; c: number }) => {
        if (!draggableFieldLabel) return
        frameRef.value?.setCellValue(position.r, position.c, draggableFieldLabel)
      },
      // 单元格点击事件
      cellMousedown: (cell: any, position: { r: number; c: number }) => {
        cellForm.coordinate = position.r + ',' + position.c
        cellForm.r = position.r
        cellForm.c = position.c
        cellForm.value = cell == null ? '' : cell.v
        cellForm.autoIsShow = true
        // 静态数据（不含 #{ 占位符）的单元格才可自动扩展
        cellForm.auto = cell != null && !String(cell.v ?? '').includes('#{') && cell.auto == '1'
        // 动态单元格的扩展方式
        cellForm.dynamic = cell != null && String(cell.v ?? '').includes('#{')
        cellForm.merged = cell?.mc != null
        cellForm.expand = cell?.expand === 'h' ? 'h' : 'v'
        cellForm.group = cell?.group == '1'
        cellForm.hideIf = cell?.hideIf ?? ''
      }
    }
  }
  try {
    await frameRef.value!.create(options)
  } catch (error) {
    // 加载失败时 LuckysheetFrame 已在组件内给出提示
    console.error(error)
  }
}

/** 开始拖拽字段：记下要写进单元格的占位符 */
const onDragStart = (setCode: string, evt: { oldIndex: number; item: HTMLElement }) => {
  const dataset = dataSet.value.find((item) => item.code === setCode)
  // 列名称：优先按拖拽起点的下标取，取不到时退回元素文本
  const fieldLabel = dataset?.sampleFields?.[evt.oldIndex] ?? evt.item.innerText
  draggableFieldLabel = '#{' + setCode + '.' + String(fieldLabel).trim() + '}'
}

/** 结束拖拽：drop 先于 dragend，此时落点已处理完 */
const onDragEnd = () => {
  draggableFieldLabel = null
}

/** 加载可选的数据集 */
const loadDataSetOptions = async () => {
  try {
    dataSetOptions.value = (await DataSetApi.getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/** 保存：表格内容以 celldata 为准，连同数据集编码、参数默认值和版本号提交 */
const save = async () => {
  if (!reportCode) {
    message.error('缺少报表编码 reportCode')
    return
  }
  saving.value = true
  try {
    const sheets = await frameRef.value!.getAllSheets()
    // 合并的动态单元格后端只支持纵向扩展、不分组：先合并后设置、或设置后再合并的，不允许保存
    const unsupported = findMergedLayoutCell(sheets)
    if (unsupported) {
      message.warning(
        `${unsupported} 是合并的动态单元格，只支持纵向扩展、不分组，请改为纵向、关闭分组或取消合并后再保存`
      )
      return
    }
    // 清空data数据，以celldata数据为主
    sheets.forEach((sheet) => {
      sheet.data = []
      delete sheet[VIEW_CONFIG_KEY]
    })
    if (Object.keys(viewConfig.value).length && sheets.length) {
      sheets[0][VIEW_CONFIG_KEY] = viewConfig.value
    }
    const setParams: Record<string, Record<string, any>> = {}
    for (const item of dataSet.value) {
      if (item.unavailable) {
        // 不可选的数据集：保存的查询参数原样带回
        if (savedSetParam[item.code] !== undefined) setParams[item.code] = savedSetParam[item.code]
      } else if (item.dataSetParams?.length) {
        // 查看设置里填了默认值的参数用默认值，其余同旧报表用数据集的示例值
        setParams[item.code] = Object.fromEntries(
          item.dataSetParams.map((param) => [
            param.name,
            viewConfig.value.params?.[item.code]?.[param.name]?.defaultValue ?? param.sampleValue
          ])
        )
      }
    }
    // 版本号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖；需刷新后再改
    excelVersion = await ExcelApi.saveExcel({
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(sheets),
      version: excelVersion
    })
    message.success('保存成功')
  } catch (error) {
    // 接口错误宿主已提示；表格未就绪等本地错误在此提示
    if (error instanceof Error) message.error(error.message)
  } finally {
    saving.value = false
  }
}

/** 找出设置了横向扩展或分组的合并动态单元格，返回「工作表 单元格」，没有时返回 undefined */
const findMergedLayoutCell = (sheets: any[]): string | undefined => {
  for (const sheet of sheets) {
    for (const item of sheet.celldata ?? []) {
      const v = item?.v
      if (v?.mc == null || !String(v.v ?? '').includes('#{')) continue
      if (v.expand === 'h' || v.group == '1') {
        let column = ''
        for (let c = Number(item.c); c >= 0; c = Math.floor(c / 26) - 1) {
          column = String.fromCharCode(65 + (c % 26)) + column
        }
        return `工作表「${sheet.name}」的 ${column}${Number(item.r) + 1}`
      }
    }
  }
  return undefined
}

/** 预览：新窗口打开查看器 */
const preview = () => {
  const routeUrl = router.resolve({ path: '/report/aj/excel/viewer', query: { reportCode } })
  window.open(routeUrl.href, '_blank')
}

/** 加入弹窗里勾选的数据集 */
const addSelectedDataSets = async () => {
  dataSetVisible.value = false
  for (const item of dataSetSelection.value) {
    await addDataSet(item.code)
  }
}

/**
 * 按数据集编码取字段与参数并加入（get-by-code 只披露设计器需要的最少字段）；已加入的不重复加
 *
 * @return 是否已加入（含之前已加入）；取不到数据集时为 false
 */
const addDataSet = async (setCode: string) => {
  let data: DataSetApi.AjDataSetByCodeVO | null
  try {
    data = await DataSetApi.getDataSetByCode(setCode)
  } catch {
    return false
  }
  if (!data) return false
  if (dataSet.value.some((item) => item.code === data.code)) return true
  dataSet.value.push(data)
  activeNames.value = [...activeNames.value, data.code]
  return true
}

/** 移除已加入的数据集 */
const removeDataSet = (target: DataSetApi.AjDataSetByCodeVO) => {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

/** 打开查看设置 */
const openViewConfig = () => {
  viewConfigLoaded.value = true
  viewConfigVisible.value = true
}

/** 切换当前单元格的自动扩展 */
const handleAutoChange = (auto: string | number | boolean) => {
  frameRef.value?.setCellValue(cellForm.r, cellForm.c, { auto: auto ? '1' : '0' })
}

/** 切换当前动态单元格的扩展方向 */
const handleExpandChange = (expand: string | number | boolean | undefined) => {
  frameRef.value?.setCellValue(cellForm.r, cellForm.c, { expand: expand === 'h' ? 'h' : 'v' })
}

/** 切换当前动态单元格的分组 */
const handleGroupChange = (group: string | number | boolean) => {
  frameRef.value?.setCellValue(cellForm.r, cellForm.c, { group: group ? '1' : '0' })
}

/** 修改当前动态单元格的隐藏行条件 */
const handleHideIfChange = (hideIf: string) => {
  frameRef.value?.setCellValue(cellForm.r, cellForm.c, { hideIf: hideIf.trim() })
}

onMounted(async () => {
  if (!hasDesignPermission) return
  await loadDataSetOptions()
  await design()
})
</script>

<style scoped lang="scss">
// 工具栏的图标按钮：覆盖 el-button 链接按钮的内边距、字号、颜色
.aj-excel-designer__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}

// 数据集折叠面板去掉上下边框；relative 是删除按钮（absolute）的定位参照
.aj-excel-designer__datasets {
  :deep(.el-collapse) {
    position: relative;
    border-top: 0;
    border-bottom: 0;
  }

  :deep(.el-collapse-item__header) {
    border-bottom: 0 !important;
  }
}
</style>
