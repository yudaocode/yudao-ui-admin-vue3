import type { InjectionKey, Ref } from 'vue'
import type { UploadRequestOptions } from 'element-plus'
import type {
  AjDashboardContentVO,
  AjDashboardDesignReqVO,
  AjDashboardDesignRespVO,
  AjDashboardWidgetVO
} from '@/api/report/ajreport/dashboard'

import { provide, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { cloneDeep, isPlainObject } from '@/utils'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import {
  designDashboard,
  exportDashboard as exportDashboardApi,
  getDashboardDesign,
  importDashboard
} from '@/api/report/ajreport/dashboard'
import { DASHBOARD_REPORT_CODE_KEY } from '@/views/report/ajreport/dashboard/components/core/data/report-code-context'
import { parseDashboardContent } from '@/views/report/ajreport/dashboard/components/core/data/dashboard-content'
import { getToolByCode } from '@/views/report/ajreport/dashboard/designer/tools/index'
import { AJ_DASHBOARD_EXPORT_TYPE, AJ_DASHBOARD_FIT_MODE } from '@/utils/constants'
import {
  AJ_DASHBOARD_FIT_QUERY,
  isAjDashboardFitMode,
  toAjDashboardFitQuery
} from '@/views/report/ajreport/utils'

/**
 * 保存前要先应用的面板修改：数据面板（dynamic-components.vue）改了数据集、参数、字段用途但没点「刷新」时，
 * 由它在这里登记，保存时先按「刷新」同样回传给组件，再保存。
 * 返回 false 表示有修改但现在还不能应用（新选的数据集还在加载或加载失败），这次不保存
 */
export const PENDING_DATA_APPLIERS_KEY: InjectionKey<Set<() => boolean>> = Symbol(
  'ajDashboardPendingDataAppliers'
)

/**
 * 设计器的取数和持久化：打开时取大屏详情并按 name 把保存的值填回组件配置，保存、预览、导出 ZIP、导入 ZIP。
 *
 * 首次取数由 index.vue 在有设计权限时调用 getData。
 */
export const usePersist = (ctx: {
  widgets: Ref<any[]> // 画布上的组件
  dashboard: Ref<Record<string, any>> // 大屏属性（标题、宽高、背景、刷新间隔）
  bigscreenWidth: Ref<number | string>
  bigscreenHeight: Ref<number | string>
  toolbarRef: Ref<any> // 顶部工具栏（designer-toolbar.vue），导入后清空已选文件
  screenOptions: Ref<Record<string, any>> // 本设计器的大屏根配置项，打开、导入时重建
  selectScreen: () => void // 右侧面板切到大屏
  resetSelectionAfterWidgetsReplaced: () => void
  resetHistory: () => void // 首次载入后清空撤销历史，载入的大屏作为起点
}) => {
  const { widgets, dashboard, bigscreenWidth, bigscreenHeight } = ctx
  const message = useMessage()
  const router = useRouter()

  const reportCode = useRoute().query.reportCode as string
  const dataLoaded = ref(false) // 初始数据是否已取回；未取回前保存会用空画布覆盖库里的组件
  const saving = ref(false) // 设计保存中，防止重复提交
  // 报表编号、版本号（乐观锁）：取自详情顶层的 reportId、version（从未保存过设计时也有，version 可能是 0，0 是合法值），
  // 保存必须带，保存成功后换成接口返回的新版本号；详情没有 reportId（报表不存在）或没取回时为空，不允许保存
  const reportId = ref<number | null>(null)
  const dashboardVersion = ref<number | null>(null)
  const pendingDataAppliers = new Set<() => boolean>()
  provide(PENDING_DATA_APPLIERS_KEY, pendingDataAppliers)
  // 组件登录态取数的请求体必须带当前大屏的编码，取自路由
  provide(DASHBOARD_REPORT_CODE_KEY, () => reportCode)

  /** 取大屏详情，填回画布和大屏属性 */
  const getData = async () => {
    let data: AjDashboardDesignRespVO
    try {
      data = await getDashboardDesign(reportCode)
    } catch {
      return // 失败时宿主请求封装已提示，画布保持原样（首次加载失败时 dataLoaded 仍为 false，挡住保存）
    }
    // 设计内容按 content 解析；报表编号、版本号取详情顶层
    const content = parseDashboardContent(data.content)
    if (content === undefined) {
      // 库里的内容读不出：按加载失败处理，画布保持原样且不允许保存，避免用空画布覆盖已有内容
      dataLoaded.value = false
      message.error('大屏设计内容无法读取，不能在设计器中打开')
      return
    }
    widgets.value = initWidgetsData(content ? content.widgets : [])
    if (!dataLoaded.value) {
      // 首次载入：载入前的空画布不留在历史里，这次载入（widgets 监听随后记录）就是撤销的起点；导入后重新取数不清历史
      ctx.resetHistory()
    }
    reportId.value = data.reportId ?? null
    dashboardVersion.value = data.version ?? null
    dashboard.value = initScreenData(content && content.dashboard)
    bigscreenWidth.value = dashboard.value.width
    bigscreenHeight.value = dashboard.value.height
    dataLoaded.value = true
  }

  /** 组件数据：按类型找到组件配置，把保存的值填回去 */
  const initWidgetsData = (list: AjDashboardWidgetVO[]) => {
    const widgetsData: any[] = []
    for (let i = 0; i < list.length; i++) {
      const widget = list[i]
      const { setup, data, position } = { ...widget.value }
      const obj: any = {
        type: widget.type,
        value: { setup, data, position }
      }
      const tool = cloneDeep(getToolByCode(widget.type))
      if (!tool) {
        const content = '暂未提供该组件或该组件下线了，组件code: ' + widget.type
        if (import.meta.env.DEV) {
          message.error(content)
        }
        continue // 找不到就跳过，避免整个报表都加载不出来
      }
      obj.options = setDefaultWidgetConfigValue(widget.value, tool.options)
      obj.value.widgetId = obj.value.setup.widgetId
      // 编组：保存在 setup.groupId，运行时放到 value.groupId（右侧面板改配置会整体替换 setup，不能只存在 setup 里）
      if (obj.value.setup.groupId) {
        obj.value.groupId = obj.value.setup.groupId
      }
      widgetsData.push(obj)
    }
    return widgetsData
  }

  /** 重写默认数据 */
  const setDefaultWidgetConfigValue = (data, option) => {
    setConfigValue(data.setup, option.setup)
    setConfigValue(data.position, option.position)
    setConfigValue(data.data, option.data)
    return option
  }

  /** 按 name 把保存的值写进配置项（含折叠分组里的配置项） */
  const setConfigValue = (objValue, setup) => {
    Object.keys(objValue || {}).forEach((key) => {
      setup.forEach((item) => {
        if (isPlainObject(item) && key == item.name) {
          item.value = objValue[key]
        }
        if (Array.isArray(item)) {
          item.forEach((itemChild) => {
            itemChild.list.forEach((el) => {
              if (key == el.name) {
                el.value = objValue[key]
              }
            })
          })
        }
      })
    })
  }

  /**
   * 大屏数据：填回大屏配置项，右侧面板切到大屏，返回大屏属性（缺省值固定）。
   * 配置项每次从默认配置深拷贝后再填：不改写共享的 screenConfig，保存的数据里没有的键（如背景图）回到默认值，不沿用上一个大屏的
   * 刷新间隔也要返回：只改组件、不动大屏面板时保存仍带原间隔；0 或缺省为 0（不刷新），与面板默认值一致
   */
  const initScreenData = (data) => {
    const optionScreen = cloneDeep(getToolByCode('screen')!.options)
    setConfigValue(data, optionScreen.setup)
    ctx.screenOptions.value = optionScreen
    ctx.selectScreen()
    return {
      backgroundColor: (data && data.backgroundColor) || (!data ? '#1e1e1e' : ''),
      backgroundImageUrl: (data && data.backgroundImageUrl) || '',
      height: (data && data.height) || '1080',
      refreshSeconds: (data && data.refreshSeconds) || 0,
      title: (data && data.title) || '',
      width: (data && data.width) || '1920',
      // 适配方式：新大屏还没有保存时按等比居中，与库里列默认值、大屏设置面板的缺省值一致
      fitMode: isAjDashboardFitMode(data && data.fitMode)
        ? data.fitMode
        : AJ_DASHBOARD_FIT_MODE.CONTAIN
    }
  }

  /** 保存 */
  const saveData = async () => {
    if (saving.value) {
      return // 上一次保存还没返回
    }
    if (!dataLoaded.value) {
      // 初始数据还没取回（取数慢或失败）：此时保存会把库里已有的组件整体覆盖掉
      message.warning('大屏数据尚未加载完成，请稍后再保存')
      return
    }
    // 数据面板上未点「刷新」的修改先写回组件（同步完成），保存的是面板上看到的定义；
    // 修改还不能应用时（新选的数据集还在加载或加载失败）不保存，不能把旧定义保存后提示成功
    for (const apply of pendingDataAppliers) {
      if (!apply()) {
        message.warning(
          '数据面板新选的数据集还在加载或加载失败，请等加载完成（或重新选择数据集）后再保存'
        )
        return
      }
    }
    if (reportId.value == null || dashboardVersion.value == null) {
      // 报表不存在（详情没有 reportId）：不能保存，不会隐式创建报表
      message.error('大屏报表不存在或没有加载成功，不能保存')
      return
    }
    if (!widgets.value || widgets.value.length == 0) {
      message.error('请添加组件')
      return
    }
    const { title, width, height, backgroundColor, backgroundImageUrl, refreshSeconds, fitMode } = {
      ...dashboard.value
    }
    widgets.value.forEach((widget) => {
      widget.value.setup.widgetId = widget.value.widgetId
      widget.value.setup.widgetCode = widget.type
      // 编组随 setup 保存（无表结构变化），导出、导入 ZIP 同样带上；没有编组时去掉，解除编组后不残留
      if (widget.value.groupId) {
        widget.value.setup.groupId = widget.value.groupId
      } else {
        delete widget.value.setup.groupId
      }
    })
    // 完整的设计内容 {dashboard, widgets} 由这里生成，后端原样保存，详情原样返回
    const content: AjDashboardContentVO = {
      dashboard: {
        title,
        width: Number(width),
        height: Number(height),
        backgroundColor,
        backgroundImageUrl,
        refreshSeconds,
        // 适配方式显式带上（后端不校验、不兜底）：大屏数据载入时已补等比居中，这里再挡住面板里的异常值
        fitMode: isAjDashboardFitMode(fitMode) ? fitMode : AJ_DASHBOARD_FIT_MODE.CONTAIN
      },
      widgets: widgets.value
    }
    const screenData: AjDashboardDesignReqVO = {
      reportId: reportId.value,
      reportCode,
      version: dashboardVersion.value,
      content: JSON.stringify(content)
    }
    saving.value = true
    try {
      // 失败时宿主请求封装已弹出错误提示（取消的请求除外），这里只在成功时提示
      // 版本冲突（别人已保存、导入，或在后台改过基本信息）时后端返回「数据已被他人修改，请刷新后重试」，不更新本地版本号
      dashboardVersion.value = await designDashboard(screenData)
      message.success('保存成功！')
    } catch {
      // 提示已由宿主请求封装弹出
    } finally {
      saving.value = false
    }
  }

  /**
   * 预览：新窗口打开后台预览页
   *
   * @param fit 不传时按已保存的大屏设置「适配方式」；传适配方式（见 AJ_DASHBOARD_FIT_MODE）时查看页带 ajDashboardFit
   *            （contain、width、height、fill），只覆盖这次预览、不保存；true 同拉伸铺满（原「铺满预览」）
   */
  const viewScreen = (fit?: boolean | number) => {
    const query = toAjDashboardFitQuery(fit === true ? AJ_DASHBOARD_FIT_MODE.FILL : fit)
    const routeUrl = router.resolve({
      path: '/report/aj/dashboard/viewer',
      query: query ? { reportCode, [AJ_DASHBOARD_FIT_QUERY]: query } : { reportCode }
    })
    openWindow(routeUrl.href)
  }

  /** 导出 ZIP；showDataSet 取值见 AJ_DASHBOARD_EXPORT_TYPE */
  const exportDashboard = async (showDataSet: number) => {
    // 完整包附带数据集定义，没有数据集查询权限时说明原因，不发请求（后端同样拒绝）
    if (
      showDataSet === AJ_DASHBOARD_EXPORT_TYPE.WITH_DATA_SET &&
      !checkPermi(['report:aj:data-set:query'])
    ) {
      message.warning(
        '导出完整包会附带数据集定义（SQL、脚本），需要数据集查询权限，当前账号没有该权限；可改用其他两种导出'
      )
      return
    }
    let res
    try {
      res = await exportDashboardApi({ reportCode, showDataSet })
    } catch {
      return // 失败时宿主请求封装已弹出提示
    }
    download.file(res, reportCode + '.zip')
  }

  /**
   * el-upload 的 http-request：POST /report/aj/dashboard/import，表单字段 reportCode、file
   * 导入按钮和上传控件在顶部工具栏 designer-toolbar.vue 里，结束后通过它清空已选文件
   */
  const handleUpload = async (options: UploadRequestOptions) => {
    let imported = false
    try {
      await importDashboard(reportCode, options.file)
      imported = true
    } catch {
      // 失败时宿主请求封装已弹出具体原因（如「导入文件不合法：缺少 dashboard.json」），这里不再补弹。画布保持原样。
    }
    ctx.toolbarRef.value?.clearImportFiles()
    if (!imported) {
      return
    }
    await getData()
    ctx.resetSelectionAfterWidgetsReplaced() // 导入前选中的组件已被换掉，清掉选中框
    message.success('导入成功！')
  }

  return {
    reportCode,
    getData,
    saveData,
    viewScreen,
    exportDashboard,
    handleUpload
  }
}
