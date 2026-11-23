<template>
  <div :style="styleObj">
    <roll-list
      v-if="hackReset"
      :options="options"
      :count="(list || []).length"
      :row-height="tableRowHeight().height"
      class="txtScroll-top"
    >
      <!--表头-->
      <template #head>
        <div class="title">
          <div
            v-for="(item, index) in header"
            :key="index"
            :style="[headerTableStyle, tableFiledWidth(index), tableRowHeight()]"
          >
            {{ item.name }}
          </div>
        </div>
      </template>
      <!--数据（loop 效果时末尾追加前 vis 行的副本，用于无缝滚动）-->
      <template #default>
        <li v-for="(row, rowIdx) in rollList" :key="rowIdx" :style="tableRowHeight()">
          <div
            v-for="(itemChild, idx) in header"
            :key="idx"
            :style="[bodyTableStyle, bodyTable(row.index), tableFiledWidth(idx), tableRowHeight()]"
          >
            {{ row.item[itemChild.key] }}
          </div>
        </li>
      </template>
    </roll-list>

    <!-- 添加导出按钮，仅在预览模式显示 -->
    <div
      v-if="ispreview && optionsSetUp.showExportButton"
      class="export-button-container"
      :style="exportButtonContainerStyle"
    >
      <div class="export-button" :style="exportButtonStyle" @click="openExportDialog">
        <span class="button-text">导出</span>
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
      class="export-dialog"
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
          <div class="export-info">
            <p><Icon icon="ep:info-filled" class="export-info-icon" /> 表格名称：数据表</p>
            <p
              ><Icon icon="ep:tickets" class="export-info-icon" /> 数据总量：{{ list.length }}行
              {{ header.length }}列</p
            >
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
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，取数、定时刷新、联动目标走共用的 support/useWidget.ts；表头、行样式、滚动参数、强制重建滚动列表、导出 Excel/CSV 和卸载清理不变；ElMessage 改用宿主 useMessage
// TODO @AI：uncoss
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'
import RollList from './RollList.vue'
import { buildXlsxBlob } from './xlsxWriter.js'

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
    padding: '0 12px',
    fontSize: `${iconSize}px`,
    backgroundColor: 'rgba(39, 174, 96, 0.9)',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 12px 0 rgba(0, 0, 0, 0.1)',
    color: '#ffffff'
  }
})
const exportButtonContainerStyle = computed(() => {
  // 计算按钮容器的位置，使其恰好超出表头几个像素：按钮高度 + 5px 的间距
  const buttonHeight = parseInt(exportButtonStyle.value.height)
  return {
    position: 'absolute' as const,
    top: `-${buttonHeight + 5}px`,
    right: '10px',
    zIndex: '100'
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

// vue hack 之强制刷新组件（滚动列表按新的行数、参数重新开始）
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
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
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

// 计算 奇偶背景色
const bodyTable = (index) => ({
  'background-color': index % 2 ? optionsSetUp.value.eventColor : optionsSetUp.value.oldColor
})
const tableRowHeight = () => ({
  height: optionsSetUp.value.rowHeight ? optionsSetUp.value.rowHeight + 'px' : options.rowHeight
})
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

// 打开导出对话框前检查设备类型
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

// 确认导出方法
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

// 执行Excel导出
const doExportExcel = () => {
  try {
    // 准备数据：表头和内容
    const tableHeaders = header.value.map((header) => header.name)
    const tableKeys = header.value.map((header) => header.key)

    // 二维行数据，按列顺序从列表数据映射
    const rows = list.value.map((row) => tableKeys.map((key) => row[key]))

    // 计算列宽 - 动态计算合适的列宽（同源逻辑：标题和内容的最大长度 + 2，最大 50 个字符）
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

    // 零依赖的 xlsx 写出（替代源的 xlsx 包），工作表名与源一致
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

// 执行CSV导出
const doExportCSV = () => {
  // 准备表头和数据
  const tableHeaders = header.value.map((header) => header.name)
  const tableKeys = header.value.map((header) => header.key)

  // 创建CSV内容
  let csvContent = '\uFEFF' // 添加BOM标记以支持中文

  // 添加表头
  csvContent += tableHeaders.join(',') + '\r\n'

  // 添加数据行
  list.value.forEach((row) => {
    const rowValues = tableKeys.map((key) => {
      const value = row[key] !== undefined && row[key] !== null ? row[key] : ''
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
  // 添加窗口大小变化监听
  checkDeviceType()
  window.addEventListener('resize', checkDeviceType)
})

onBeforeUnmount(() => {
  // 移除窗口大小变化监听（动态数据刷新定时器由 useWidget 在卸载时清理）
  window.removeEventListener('resize', checkDeviceType)
})
</script>
<style lang="scss" scoped>
/* 本例子css */
.txtScroll-top {
  position: relative;
  overflow: hidden;
}

.title {
  display: flex;
  flex-direction: row;
  width: 100%;
}

.title > div {
  width: 100%;
  height: 50px;
  line-height: 50px;
}

.txtScroll-top .infoList li {
  //line-height: 50px;
  display: flex;
  height: 50px;
  flex-direction: row;
}

.txtScroll-top .infoList li > div {
  display: flex;
  width: 100%;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
}

/* 添加导出按钮样式 */
.export-button-container {
  position: absolute;
  right: 0;
  z-index: 100;

  .export-button {
    cursor: pointer;
    box-shadow: 0 2px 8px rgb(0 0 0 / 15%);
    transition: all 0.3s ease;

    &:hover {
      background-color: rgb(39 174 96 / 100%) !important;
      transform: scale(1.05);
      box-shadow: 0 4px 12px rgb(0 0 0 / 20%);
    }

    .button-text {
      font-size: 14px;
      font-weight: 500;
    }
  }
}

/* 添加导出信息样式 */
.export-info {
  padding: 10px 15px;
  margin-top: 5px;
  background-color: #f5f7fa;
  border-radius: 4px;

  p {
    display: flex;
    margin: 5px 0;
    font-size: 13px;
    color: #606266;
    align-items: center;

    .export-info-icon {
      margin-right: 5px;
      color: #409eff;
    }
  }
}

/* 确保对话框在大屏中显示正常 */
:deep(.el-dialog) {
  position: relative;
  z-index: 9999 !important;
  background-color: #fff;
  border-radius: 6px;
  box-shadow: 0 3px 10px rgb(0 0 0 / 30%);

  .el-dialog__header {
    padding: 15px 20px;
    border-bottom: 1px solid #e4e7ed;
  }

  .el-dialog__body {
    padding: 20px;
  }

  .el-dialog__footer {
    padding: 10px 20px 15px;
    border-top: 1px solid #e4e7ed;
  }

  .el-form-item {
    margin-bottom: 15px;
  }
}

/* 为移动设备添加特定样式 */
:deep(.export-dialog) {
  @media screen and (width <= 576px) {
    display: flex;
    flex-direction: column;
    margin: 0 !important;

    .el-dialog {
      display: flex;
      width: 100% !important;
      height: 100%;
      max-width: 100%;
      margin: 0 !important;
      border-radius: 0;
      flex-direction: column;

      .el-dialog__body {
        padding: 15px;
        overflow-y: auto;
        flex: 1;
      }

      .el-form-item__label {
        width: 80px !important;
      }

      .el-radio-group {
        display: flex;
        flex-direction: column;

        .el-radio {
          margin-bottom: 10px;
          margin-left: 0;
        }
      }
    }
  }

  @media screen and (width <= 768px) {
    .el-form-item__label {
      width: 80px !important;
    }

    .el-form {
      .el-radio-group {
        flex-wrap: wrap;
      }
    }
  }
}
</style>
