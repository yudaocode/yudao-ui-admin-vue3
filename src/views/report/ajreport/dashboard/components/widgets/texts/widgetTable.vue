<template>
  <div :style="styleObj">
    <roll-list
      v-if="hackReset"
      :options="options"
      :count="(list || []).length"
      :row-height="tableRowHeight().height"
    >
      <!--表头-->
      <template #head>
        <div class="w-full flex flex-row">
          <div
            v-for="(item, index) in header"
            :key="index"
            class="h-50px w-full leading-50px"
            :style="[headerTableStyle, tableFiledWidth(index), tableRowHeight(), headerAlign(item)]"
          >
            {{ item.name }}
          </div>
        </div>
      </template>
      <!--数据（loop 效果时末尾追加前 vis 行的副本，用于无缝滚动）-->
      <template #default>
        <li
          v-for="(row, rowIdx) in rollList"
          :key="rowIdx"
          class="h-50px flex flex-row"
          :style="tableRowHeight()"
        >
          <!-- 列的条件样式（见 tableCondition.ts）排在最后，命中时覆盖表体文字颜色和奇偶行背景；
               min-w-0：单行省略时长文本不把未指定宽度的列撑宽，各列同表头等分；水平位置见 bodyAlign -->
          <div
            v-for="(itemChild, idx) in header"
            :key="idx"
            class="min-w-0 w-full flex flex-wrap items-center"
            :style="[
              bodyTableStyle,
              bodyTable(row.index),
              tableFiledWidth(idx),
              tableRowHeight(),
              bodyAlign(itemChild),
              getTableConditionStyle(itemChild.conditions, row.item[itemChild.key])
            ]"
          >
            <!-- 显示方式为 HTML 且值是字符串时按净化后的 HTML 渲染，其余同原来按文本显示；
                 HTML 限制在单元格宽高内，换行多时超出部分隐藏，不盖住下一行 -->
            <span
              v-if="isHtmlColumn(itemChild) && typeof row.item[itemChild.key] === 'string'"
              v-table-html="row.item[itemChild.key]"
              class="max-h-full max-w-full overflow-hidden"
            ></span>
            <!-- 文本同样限制在单元格内、不盖住下一行：默认单行，超出显示省略号；开启「文字换行」时在行高内折行，
                 超出部分隐藏。悬浮显示全文 -->
            <span
              v-else
              class="max-h-full max-w-full overflow-hidden"
              :class="optionsSetUp.bodyTextWrap ? 'break-words' : 'truncate'"
              :title="toCellTitle(row.item[itemChild.key])"
            >
              {{ row.item[itemChild.key] }}
            </span>
          </div>
        </li>
      </template>
    </roll-list>

    <!-- 导出按钮，仅在预览模式显示；高度、字号随表头字号计算，其余为固定样式 -->
    <div
      v-if="ispreview && optionsSetUp.showExportButton"
      class="absolute right-10px z-100"
      :style="exportButtonContainerStyle"
    >
      <div
        class="flex cursor-pointer items-center justify-center rounded-4px bg-[rgb(39_174_96/90%)] px-12px text-white shadow-[0_2px_12px_0_rgb(0_0_0/10%)] transition-all duration-300 hover:scale-105 hover:bg-[rgb(39_174_96)]"
        :style="exportButtonStyle"
        @click="openExportDialog"
      >
        <span class="text-14px font-500">导出</span>
      </div>
    </div>

    <!-- 导出对话框 -->
    <el-dialog
      title="导出表格数据"
      v-model="exportDialogVisible"
      :width="dialogWidth"
      :fullscreen="isMobile"
      :close-on-click-modal="false"
      center
      append-to-body
      :z-index="9999"
      class="aj-dashboard-table-export-dialog"
    >
      <el-form :model="exportForm" label-width="100px" size="small">
        <el-form-item label="文件名称">
          <el-input v-model="exportForm.fileName" placeholder="请输入文件名称" clearable />
        </el-form-item>
        <el-form-item label="导出格式">
          <el-radio-group v-model="exportForm.format">
            <el-radio value="excel">Excel格式(.xlsx)</el-radio>
            <el-radio value="csv">CSV格式(.csv)</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <div class="mt-5px rounded-4px bg-[#f5f7fa] px-15px py-10px">
            <p class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:info-filled" class="mr-5px text-[#409eff]" /> 表格名称：数据表
            </p>
            <p class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:tickets" class="mr-5px text-[#409eff]" /> 数据总量：{{ list.length }}行
              {{ header.length }}列
            </p>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="exportDialogVisible = false">取 消</el-button>
          <el-button size="small" type="primary" @click="confirmExport" :loading="exporting"
            >确定导出</el-button
          >
        </span>
      </template>
    </el-dialog>
  </div>
</template>
<script lang="ts" setup>
import { toDisplayString } from 'vue'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/useWidget'
import RollList from './RollList.vue'
import { buildXlsxBlob } from './xlsxWriter'
import { escapeCsvFormula, isHtmlColumn, toTableHtmlText, vTableHtml } from './tableHtml'
import { getTableConditionStyle } from './tableCondition'

defineOptions({ name: 'widgetTable' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const {
  optionsSetup: optionsSetUp,
  optionsData,
  optionsStyle: optionsPosition,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const message = useMessage()

const hackReset = ref(true)
// 传给滚动列表的参数（handlerRollFn、visConfig 按配置改写）
const options = reactive<Record<string, any>>({
  titCell: '.hd ul',
  mainCell: '.bd ul',
  effect: 'topLoop',
  autoPage: true,
  autoPlay: true,
  vis: 5,
  rowHeight: '50px'
})
const header = ref<any[]>([])
const list = ref<any>([])
// 导出对话框相关数据
const exportDialogVisible = ref(false)
const exporting = ref(false)
const exportForm = reactive({
  fileName: '',
  format: 'excel'
})
// 设备检测变量
const isMobile = ref(false)
const screenWidth = ref(window.innerWidth)

// 渲染到滚动列表里的行：topLoop 且行数大于可视行数时，末尾追加前 vis 行的副本（无缝滚动）
const rollList = computed(() => {
  const rows = (list.value || []).map((item, index) => ({ item, index }))
  const vis = Number(options.vis) || 1
  if (options.effect === 'topLoop' && rows.length > vis) {
    return rows.concat(rows.slice(0, vis))
  }
  return rows
})
const styleObj = computed(() => {
  const allStyle = optionsPosition.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: allStyle.width + 'px',
    height: allStyle.height + 'px',
    left: allStyle.left + 'px',
    top: allStyle.top + 'px',
    background: optionsSetUp.value.tableBgColor
  }
})
const headerTableStyle = computed(() => {
  const headStyle = optionsSetUp.value
  return {
    'text-align': headStyle.textAlignHeader,
    'font-size': headStyle.fontSizeHeader + 'px',
    'font-weight': headStyle.headTextFontWeight,
    'font-style': headStyle.headTextFontStyle,
    'font-family': headStyle.headTextFontFamily,
    'border-style': headStyle.isLine ? 'solid' : 'none',
    'border-width': headStyle.borderWidth + 'px',
    'border-color': headStyle.borderColor,
    'line-height': headStyle.rowHeight + 'px',
    display: headStyle.isHeader ? 'block' : 'none',
    color: headStyle.headColor,
    'background-color': headStyle.headBackColor
  }
})
const bodyTableStyle = computed(() => {
  const bodyStyle = optionsSetUp.value
  return {
    'text-align': bodyStyle.textAlignBody,
    'font-size': bodyStyle.fontSizeBody + 'px',
    'font-weight': bodyStyle.bodyTextFontWeight,
    'font-style': bodyStyle.bodyTextFontStyle,
    'font-family': bodyStyle.bodyTextFontFamily,
    'border-style': bodyStyle.isLine ? 'solid' : 'none',
    'border-width': bodyStyle.borderWidth + 'px',
    'border-color': bodyStyle.borderColor,
    color: bodyStyle.bodyColor
  }
})
const exportButtonStyle = computed(() => {
  // 根据表头字体大小动态计算按钮大小
  const headerFontSize = parseInt(optionsSetUp.value.fontSizeHeader || 16)

  // 计算图标尺寸，基于表头字体大小
  const iconSize = Math.max(14, Math.min(24, headerFontSize * 1.1))

  // 计算按钮高度，略大于图标尺寸
  const buttonHeight = Math.round(iconSize * 1.8)

  return {
    height: `${buttonHeight}px`,
    fontSize: `${iconSize}px`
  }
})
const exportButtonContainerStyle = computed(() => {
  // 计算按钮容器的位置，使其恰好超出表头几个像素：按钮高度 + 5px 的间距
  const buttonHeight = parseInt(exportButtonStyle.value.height)
  return {
    top: `-${buttonHeight + 5}px`
  }
})
// 对话框宽度
const dialogWidth = computed(() => {
  if (isMobile.value) {
    return '100%'
  } else if (screenWidth.value < 768) {
    return '90%'
  } else if (screenWidth.value < 992) {
    return '80%'
  } else if (screenWidth.value < 1200) {
    return '60%'
  } else {
    return '420px'
  }
})

// 强制刷新滚动列表，按新的行数、参数重新开始
const hackResetFun = () => {
  hackReset.value = false
  nextTick(() => {
    hackReset.value = true
  })
}

const handlerRollFn = () => {
  const rollSet = optionsSetUp.value
  options.autoPlay = rollSet.isRoll
  options.effect = rollSet.effect
  options.interTime = rollSet.interTime
  options.delayTime = rollSet.delayTime
  options.scroll = rollSet.scroll
  hackResetFun()
}

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  // 联动目标收到消息：先把联动值写进取数参数 contextData（即 props.value 里的真实参数）。
  // 有值变化时由下方对 props.value 的深度监听统一重新取数；没有变化（如相同参数再次查询）时监听不触发，
  // 由这里接着取一次。同一次联动只请求一次；变化的判断同 Vue（Object.is）。静态数据、没有对应参数时不取数
  if (e) {
    const contextData = optionsData.value.dynamicData?.contextData || {}
    const keys = (paramsConfig || [])
      .map((conf) => conf.targetKey)
      .filter((key) => key in contextData)
    const before = keys.map((key) => contextData[key])
    mapLinkageParams(e, paramsConfig)
    const changed = keys.some((key, i) => !Object.is(contextData[key], before[i]))
    if (changed || !keys.length || optionsData.value.dataType === 'staticData') {
      return
    }
  }
  stopRefresh() // 先停掉上一次的定时任务，避免重复刷新
  const dynamicData = mapLinkageParams(e, paramsConfig)
  const tableData = optionsData.value
  if (tableData.dataType == 'staticData') {
    list.value = tableData.staticData
  } else {
    loadDynamicData(dynamicData, tableData.refreshTime, (res) => {
      list.value = res
      hackResetFun()
    })
  }
}

const initData = () => {
  handlerRollFn()
  header.value = optionsSetUp.value.dynamicAddTable
  setOptionsData()
  options.vis = optionsSetUp.value.vis
}

/** 单元格内容按对齐方式在单元格里的水平位置（单元格是 flex 容器，只设 text-align 时内容仍居中） */
const JUSTIFY_CONTENT = { left: 'flex-start', center: 'center', right: 'flex-end' }

/** 表头的列对齐：列设置了对齐方式时覆盖「表头设置」的文字位置，没设置时跟随它 */
const headerAlign = (column) => (column.align ? { 'text-align': column.align } : {})

/** 表体的列对齐：列的对齐方式优先，没设置时跟随「表体设置」的文字位置；老配置没有文字位置时同原来居中 */
const bodyAlign = (column) => {
  const align = column.align || optionsSetUp.value.textAlignBody
  return { 'text-align': align, 'justify-content': JUSTIFY_CONTENT[align] || 'center' }
}

// 计算 奇偶背景色
const bodyTable = (index) => ({
  'background-color': index % 2 ? optionsSetUp.value.eventColor : optionsSetUp.value.oldColor
})
const tableRowHeight = () => ({
  height: optionsSetUp.value.rowHeight ? optionsSetUp.value.rowHeight + 'px' : options.rowHeight
})
/** 文本单元格的悬浮提示：与单元格显示的文字相同（对象、数组按 JSON），空值不提示 */
const toCellTitle = (value) =>
  value === null || value === undefined ? undefined : toDisplayString(value)
const tableFiledWidth = (index) => {
  const styleJson: Record<string, any> = {}
  if (optionsSetUp.value.dynamicAddTable[index].width) {
    styleJson['width'] = optionsSetUp.value.dynamicAddTable[index].width
  }
  return styleJson
}

// 设备类型检测
const checkDeviceType = () => {
  screenWidth.value = window.innerWidth
  isMobile.value = screenWidth.value <= 576
}

/** 打开导出对话框前先检查设备类型 */
const openExportDialog = () => {
  if (!list.value || list.value.length === 0) {
    message.warning('没有数据可导出')
    return
  }

  // 重新检查设备类型
  checkDeviceType()

  // 设置默认文件名（表格名称+日期时间）
  const now = new Date()
  const dateStr = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`
  const timeStr = `${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`

  // 准备对话框数据
  exportForm.fileName = `表格数据_${dateStr}_${timeStr}`
  exportForm.format = 'excel' // 默认选择Excel格式

  // 显示导出对话框
  exportDialogVisible.value = true
}

/** 确认导出：文件名不能为空，按所选格式导出 */
const confirmExport = () => {
  // 检查文件名是否为空
  if (!exportForm.fileName || exportForm.fileName.trim() === '') {
    message.warning('请输入文件名')
    return
  }

  // 设置导出中状态
  exporting.value = true

  // 根据选择的格式执行不同的导出方法
  try {
    if (exportForm.format === 'excel') {
      doExportExcel()
    } else {
      doExportCSV()
      // 只有CSV导出直接在这里显示成功消息和关闭对话框
      message.success('导出成功')
      exportDialogVisible.value = false
      exporting.value = false
    }
  } catch (error) {
    console.error('导出失败:', error)
    message.error('导出失败，请重试')
    exporting.value = false
  }
}

/** 导出 Excel */
const doExportExcel = () => {
  try {
    // 准备数据：表头和内容
    const tableHeaders = header.value.map((header) => header.name)

    // 二维行数据，按列顺序从列表数据映射；HTML 列导出净化后的可见文字（br 为换行），其余列原值
    const rows = list.value.map((row) =>
      header.value.map((column) =>
        isHtmlColumn(column) ? toTableHtmlText(row[column.key]) : row[column.key]
      )
    )

    // 列宽：标题和内容的最大长度 + 2，最大 50 个字符
    const colWidths = tableHeaders.map((header, index) => {
      const headerLength = header ? header.toString().length : 0
      let maxLength = headerLength
      rows.forEach((row) => {
        const cellValue = row[index]
        const cellLength = cellValue ? cellValue.toString().length : 0
        maxLength = Math.max(maxLength, cellLength)
      })
      return Math.min(50, maxLength + 2)
    })

    // 零依赖写出 xlsx，工作表名固定为「数据表」
    const blob = buildXlsxBlob(tableHeaders, rows, { sheetName: '数据表', colWidths })

    // 导出文件，使用用户指定的文件名
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${exportForm.fileName}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)

    // 导出成功
    message.success('导出成功')
    exportDialogVisible.value = false
    exporting.value = false
  } catch (err) {
    console.error('导出Excel失败:', err)
    message.error('导出Excel失败，请重试')
    exporting.value = false
  }
}

/** 导出 CSV */
const doExportCSV = () => {
  // 准备表头和数据
  const tableHeaders = header.value.map((header) => header.name)

  // 创建CSV内容
  let csvContent = '\uFEFF' // 添加BOM标记以支持中文

  // 添加表头
  csvContent += tableHeaders.join(',') + '\r\n'

  // 添加数据行
  list.value.forEach((row) => {
    const rowValues = header.value.map((column) => {
      // HTML 列：取净化后的可见文字，防公式误识别后固定加引号作为一个字段（文字可能以 br 转成的换行开头）
      const cell = isHtmlColumn(column) ? toTableHtmlText(row[column.key]) : row[column.key]
      if (isHtmlColumn(column) && typeof cell === 'string') {
        return `"${escapeCsvFormula(cell).replace(/"/g, '""')}"`
      }
      // 其余列原值；HTML 列中不是字符串的值（空、数字、布尔）同样走原逻辑
      const value = cell !== undefined && cell !== null ? cell : ''
      // 如果值包含逗号、引号或换行符，需要用引号包裹并转义内部引号
      if (
        typeof value === 'string' &&
        (value.includes(',') || value.includes('"') || value.includes('\n'))
      ) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    })
    csvContent += rowValues.join(',') + '\r\n'
  })

  // 创建Blob对象
  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8'
  })

  // 创建下载链接，使用用户指定的文件名
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${exportForm.fileName}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

watch(
  () => props.value,
  () => initData(),
  { deep: true }
)

onMounted(() => {
  initData()
  registerLinkageTarget() // 联动-目标组件逻辑
  checkDeviceType()
  // 添加窗口大小变化监听
  window.addEventListener('resize', checkDeviceType)
})

onBeforeUnmount(() => {
  // 移除窗口大小变化监听（动态数据刷新定时器由 useWidget 在卸载时清理）
  window.removeEventListener('resize', checkDeviceType)
})
</script>
<style lang="scss">
/*
 * 导出对话框：append-to-body 后对话框不在本组件 DOM 下，scoped 的 :deep 匹配不到，这里不用 scoped，
 * 全部限定在对话框自身的专属类 .aj-dashboard-table-export-dialog 下，只作用于本组件的导出对话框
 * 窄屏（≤ 576px）由 fullscreen 属性切到全屏，下面按 Element Plus 的 .is-fullscreen 调整内部布局，宽高仍由 Element Plus 控制
 */
.el-dialog.aj-dashboard-table-export-dialog {
  padding: 0;
  border-radius: 6px;
  box-shadow: 0 3px 10px rgb(0 0 0 / 30%);

  @media screen and (width <= 768px) {
    .el-form-item__label {
      width: 80px !important;
    }

    .el-radio-group {
      flex-wrap: wrap;
    }
  }

  .el-dialog__header {
    padding: 15px 20px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .el-dialog__body {
    padding: 20px;
  }

  .el-dialog__footer {
    padding: 10px 20px 15px;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .el-form-item {
    margin-bottom: 15px;
  }

  &.is-fullscreen {
    display: flex;
    flex-direction: column;
    border-radius: 0;

    .el-dialog__body {
      min-height: 0;
      padding: 15px;
      overflow-y: auto;
      flex: 1;
    }

    .el-radio-group {
      display: flex;
      flex-direction: column;
      align-items: flex-start;

      .el-radio {
        margin-right: 0;
        margin-bottom: 10px;
      }
    }
  }
}
</style>
