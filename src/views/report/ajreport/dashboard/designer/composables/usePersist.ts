// TODO @AI：需要优化下代码么？DONE：W3 把原 support/screenMixins.js 按用途拆开：取数、保存、预览、导入导出在本文件；图层、对齐、撤销重做和右键菜单在 layer.js；缩放和标尺回到设计器入口 index.vue。方法体不改（只有导入后清空已选文件改为调用顶部工具栏组件）；改成组合式函数放到 V0 批。V0 已改成组合式函数（本文件与同目录的 useLayer.ts、useSelection.ts），逻辑不变；导出改用宿主 download.file，下载的文件名和内容类型不变
import { ref, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { UploadRequestOptions } from 'element-plus'
import { cloneDeep } from 'lodash-es'
import { isObject } from '@/utils/is'
import download from '@/utils/download'
import * as DashboardApi from '@/api/report/ajreport/dashboard'
import { getToolByCode } from '@/views/report/ajreport/dashboard/designer/tools/index'

/**
 * 设计器的取数和持久化：打开时取大屏详情并按 name 把保存的值填回组件配置，保存、预览、导出 ZIP、导入 ZIP。
 *
 * 由 W3 的 mixins/persist.js 改成组合式函数（V0），保存、导入、导出的请求和提示不变。
 * 首次取数由 index.vue 在有设计权限时调用 getData。
 */
export const usePersist = (ctx: {
  widgets: Ref<any[]> // 画布上的组件
  dashboard: Ref<Record<string, any>> // 大屏属性（标题、宽高、背景、刷新间隔）
  bigscreenWidth: Ref<number | string>
  bigscreenHeight: Ref<number | string>
  toolbarRef: Ref<any> // 顶部工具栏（DesignerToolbar.vue），导入后清空已选文件
  selectScreen: () => void // 右侧面板切到大屏
  resetSelectionAfterWidgetsReplaced: () => void
}) => {
  const { widgets, dashboard, bigscreenWidth, bigscreenHeight } = ctx
  const message = useMessage()
  const router = useRouter()

  const reportCode = useRoute().query.reportCode as string
  const dataLoaded = ref(false) // 初始数据是否已取回；未取回前保存会用空画布覆盖库里的组件
  const saving = ref(false) // 保存请求进行中，防止连点产生并发保存（后端先删后插，并发会报「数据已被他人修改」）
  const dashboardVersion = ref<number | null>(null) // 大屏版本号（乐观锁）：取自详情，保存成功后换成接口返回的新版本号；尚未保存过为空

  /** 取大屏详情，填回画布和大屏属性 */
  const getData = async () => {
    let data: any
    try {
      data = await DashboardApi.getDashboard(reportCode)
    } catch {
      return // 失败时宿主请求封装已提示，画布保持原样（首次加载失败时 dataLoaded 仍为 false，挡住保存）
    }
    widgets.value = initWidgetsData(data)
    dashboardVersion.value =
      data.dashboard && data.dashboard.version != null ? data.dashboard.version : null
    dashboard.value = initScreenData(data.dashboard)
    bigscreenWidth.value = dashboard.value.width
    bigscreenHeight.value = dashboard.value.height
    dataLoaded.value = true
  }

  /** 组件数据：按类型找到组件配置，把保存的值填回去 */
  const initWidgetsData = (data) => {
    const list = data.dashboard ? data.dashboard.widgets : []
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
        if (isObject(item) && key == item.name) {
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

  /** 大屏数据：填回大屏配置项，右侧面板切到大屏，返回大屏属性（缺省值同原版） */
  const initScreenData = (data) => {
    const optionScreen = getToolByCode('screen')!.options
    setConfigValue(data, optionScreen.setup)
    ctx.selectScreen()
    return {
      backgroundColor: (data && data.backgroundColor) || (!data ? '#1e1e1e' : ''),
      backgroundImageUrl: (data && data.backgroundImageUrl) || '',
      height: (data && data.height) || '1080',
      title: (data && data.title) || '',
      width: (data && data.width) || '1920'
    }
  }

  /** 保存 */
  const saveData = async () => {
    if (saving.value) return // 上一次保存还没返回
    if (!dataLoaded.value) {
      // 初始数据还没取回（取数慢或失败）：此时保存会把库里已有的组件整体覆盖掉
      message.warning('大屏数据尚未加载完成，请稍后再保存')
      return
    }
    if (!widgets.value || widgets.value.length == 0) {
      message.error('请添加组件')
      return
    }
    const { title, width, height, backgroundColor, backgroundImageUrl, refreshSeconds } = {
      ...dashboard.value
    }
    const screenData = {
      reportCode,
      dashboard: {
        title,
        width: Number(width),
        height: Number(height),
        backgroundColor,
        backgroundImageUrl,
        refreshSeconds,
        version: dashboardVersion.value
      },
      widgets: widgets.value
    }
    screenData.widgets.forEach((widget) => {
      widget.value.setup.widgetId = widget.value.widgetId
      widget.value.setup.widgetCode = widget.type
    })
    saving.value = true
    try {
      // 失败时宿主请求封装已弹出错误提示（取消的请求除外），这里只在成功时提示
      // 版本冲突（别人已保存或导入）时后端返回「数据已被他人修改，请刷新后重试」，不更新本地版本号
      dashboardVersion.value = await DashboardApi.saveDashboard(screenData as any)
      message.success('保存成功！')
    } catch {
      // 提示已由宿主请求封装弹出
    } finally {
      saving.value = false
    }
  }

  /** 预览：新窗口打开后台预览页 */
  const viewScreen = () => {
    const routeUrl = router.resolve({
      path: '/report/aj/dashboard/viewer',
      query: { reportCode }
    })
    window.open(routeUrl.href, '_blank')
  }

  /** 导出 ZIP；showDataSet 为 1 时包含数据集 */
  const exportDashboard = async (showDataSet: number) => {
    let res
    try {
      res = await DashboardApi.exportDashboard({ reportCode, showDataSet })
    } catch {
      return // 失败时宿主请求封装已弹出提示
    }
    download.file(res, reportCode + '.zip')
  }

  /**
   * el-upload 的 http-request：POST /report/aj/dashboard/import，表单字段 reportCode、file
   * 导入按钮和上传控件在顶部工具栏 DesignerToolbar.vue 里，结束后通过它清空已选文件
   */
  const handleUpload = async (options: UploadRequestOptions) => {
    let imported = false
    try {
      await DashboardApi.importDashboard(reportCode, options.file)
      imported = true
    } catch {
      // 失败时宿主请求封装已弹出具体原因（如「导入文件不合法：缺少 dashboard.json」），这里不再补弹。画布保持原样。
    }
    ctx.toolbarRef.value?.clearImportFiles()
    if (!imported) return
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
