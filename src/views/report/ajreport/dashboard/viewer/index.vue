<!-- 大屏预览页，也供匿名分享页复用 -->
<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-5-6 11:04:24
 *
 * 属性（均可选，供匿名分享页复用）：
 *   shareToken：分享访问令牌；传了就不做权限检查，创建时调 setShareAccessToken，卸载时 clearShareAccessToken，
 *               取数改走匿名接口（见 components/core/data/shareAccess.ts）
 *   reportCode：大屏编码；不传时取路由参数 reportCode。登录态取数的请求体必须带它，通过 provide 交给组件取数层
 *   embedded：内嵌模式（看表宿主页用），默认 false；为 true 时根节点占满父容器，「拉伸铺满」按容器尺寸而不是窗口尺寸缩放
 * 适配方式：按大屏设置的 fitMode（1 等比居中、2 定宽滚动、3 定高滚动、4 拉伸铺满、5 宽度自适应，见 AJ_DASHBOARD_FIT_MODE），
 *   新大屏还没有保存时等比居中；后台预览、匿名分享共用本页，显示一致
 * 查询参数（可选）：
 *   ajDashboardFit=contain|width|height|fill|fluid：只覆盖本次查看的适配方式，不保存（原有的 ajDashboardFit=fill 照旧）
 !-->
<script lang="ts" setup>
import type { AjDashboardFitMode } from '@/utils/constants'

import { AJ_DASHBOARD_FIT_MODE } from '@/utils/constants'
import {
  getDashboard,
  setShareAccessToken,
  clearShareAccessToken
} from '@/views/report/ajreport/dashboard/components/core/data/share-access'
import { parseDashboardContent } from '@/views/report/ajreport/dashboard/components/core/data/dashboard-content'
import { DASHBOARD_REPORT_CODE_KEY } from '@/views/report/ajreport/dashboard/components/core/data/report-code-context'
import {
  resetLinkage,
  setComponentLinkage
} from '@/views/report/ajreport/dashboard/components/core/linkage/linkage-state'
import { checkPermi } from '@/utils/permission'
import {
  AJ_DASHBOARD_FIT_QUERY,
  isAjDashboardFitMode,
  parseAjDashboardFitQuery
} from '@/views/report/ajreport/utils'

import Widget from './modules/widget-view.vue'
import '../components/styles/iconfont.scss'

defineOptions({ name: 'AjDashboardViewer' })

const props = withDefaults(
  defineProps<{
    shareToken?: string
    reportCode?: string
    // 内嵌在宿主页里：拉伸铺满按容器尺寸缩放（根节点本来就占满父容器）
    embedded?: boolean
  }>(),
  {
    shareToken: '',
    reportCode: '',
    embedded: false
  }
)

const route = useRoute()

// 匿名分享访问由令牌控制，不检查登录权限；否则需要 query 或 design 权限
const hasPermission = props.shareToken
  ? true
  : checkPermi(['report:aj:dashboard:query', 'report:aj:dashboard:design'])
const viewerRef = ref<HTMLElement>() // 查看区（根节点）：按它的宽、高缩放
const wrapStyle = ref<Record<string, string>>({}) // 画布外层：按缩放后的尺寸占位
const bigScreenStyle = ref<Record<string, any>>({})
const dashboard = ref<Record<string, any>>({})
const widgets = ref<any[]>([])
const renderKey = ref(0) // 定时刷新时递增，让组件重新创建、重新取数
// 入场动画（见 core/widgets/entrance.ts）：打开大屏、切换大屏后的第一次渲染播放；定时刷新重建组件时不播放。
// entrancePending 在打开、切换时置位，第一次成功渲染组件时取走（取大屏失败、稍后重试成功时仍算第一次）
const playEntrance = ref(false)
let entrancePending = true

/**
 * 当前的适配方式：查询参数 ajDashboardFit 合法时以它为准（只本次查看），否则按大屏保存的 fitMode，都没有时等比居中
 */
const fitMode = computed<AjDashboardFitMode>(() => {
  const query = parseAjDashboardFitQuery(route.query[AJ_DASHBOARD_FIT_QUERY])
  if (query) {
    return query
  }
  const saved = dashboard.value.fitMode
  return isAjDashboardFitMode(saved) ? saved : AJ_DASHBOARD_FIT_MODE.CONTAIN
})

/**
 * 查看区的滚动方向：定宽滚动、宽度自适应只能上下滚，定高滚动只能左右滚，其余不滚动。
 * 宽度自适应预留滚动条的位置：出现滚动条时可用宽度不变，组件坐标不因此再改写一次
 */
const viewerOverflowClass = computed(() => {
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.WIDTH) {
    return 'overflow-x-hidden overflow-y-auto'
  }
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.FLUID) {
    return 'overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]'
  }
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.HEIGHT) {
    return 'overflow-x-auto overflow-y-hidden'
  }
  return 'overflow-hidden'
})

/** 大屏编码：属性优先，否则取路由参数 */
function getReportCode() {
  return props.reportCode || (route.query.reportCode as string)
}

// 组件登录态取数的请求体必须带当前大屏的编码（编码可能来自 props 而不是路由）；匿名分享取数由令牌决定大屏，不带
provide(DASHBOARD_REPORT_CODE_KEY, getReportCode)

/**
 * 组件的 key：定时刷新时 renderKey 递增，组件整体重建、重新取数。
 * 通知组件（有组件编号时）按当前大屏 + 组件编号保持实例，刷新时只更新数据，已弹出的通知不重复弹出；
 * 切换大屏、离开页面时照常卸载、清理
 */
function getWidgetKey(widget: Record<string, any>, index: number) {
  return widget.type === 'widget-notification' && widget.value?.widgetId
    ? `notification-${getReportCode()}-${widget.value.widgetId}`
    : `${renderKey.value}-${index}`
}

let refreshTimer: ReturnType<typeof setTimeout> | null = null
let resizeFrame: number | null = null // 窗口缩放：每帧最多重新计算一次缩放
let dashboardRequest: Promise<any> | null = null // 最近一次取大屏详情的请求：只有它的结果渲染、安排定时刷新；离开、卸载时置空

/**
 * 安排下一次定时刷新：间隔取最近一次成功取到的大屏设置，未设置或不大于 0 时不刷新。
 * 取数成功、失败后都调用，失败时按原间隔继续重试，网络恢复后下一个周期自动恢复刷新
 */
function scheduleRefresh() {
  if (refreshTimer) {
    clearTimeout(refreshTimer)
  }
  refreshTimer = null
  const seconds = Number(dashboard.value.refreshSeconds)
  if (seconds > 0) {
    refreshTimer = setTimeout(() => {
      getData()
    }, seconds * 1000)
  }
}

/** 取大屏详情并渲染；设置了刷新间隔时，到点再取一次 */
async function getData() {
  // 1. 取大屏详情：匿名分享走令牌接口，后台预览按 reportCode 取
  const request = (dashboardRequest = getDashboard(getReportCode()))
  let data
  try {
    data = await request
  } catch {
    // 失败时宿主请求封装已提示，匿名分享由分享页处理；页面停在原状态，已设置刷新间隔的按原间隔重试
    if (request === dashboardRequest) {
      scheduleRefresh()
    }
    return
  }
  // 已卸载、或等待期间换了大屏（包括 A → B → A 时第一次 A 的迟到结果）：不是最近一次取数，丢弃
  if (request !== dashboardRequest) {
    return
  }
  // 设计内容按 content 解析（同设计器）；还没保存过设计、或内容读不出时没有内容，页面同未设计
  const content = parseDashboardContent(data && data.content)
  if (!content) {
    scheduleRefresh()
    return
  }
  const value = content.dashboard
  dashboard.value = value

  // 2. 画布样式：设计尺寸，缩放见 setScale
  bigScreenStyle.value = {
    width: value.width + 'px',
    height: value.height + 'px',
    'background-color': value.backgroundColor,
    'background-image': 'url(' + value.backgroundImageUrl + ')',
    'background-position': '0% 0%',
    'background-size': '100% 100%',
    'background-repeat': 'initial',
    'background-attachment': 'initial',
    'background-origin': 'initial',
    'background-clip': 'initial',
    'transform-origin': '0 0'
  }

  // 3. 联动配置：重新取数（定时刷新）时先清掉旧的；旧组件的联动监听随 renderKey 换新、旧组件卸载时各自移除
  resetLinkage()
  content.widgets.forEach((item: Record<string, any>, index) => {
    item.value.widgetId = item.value.setup.widgetId
    item.value.widgetCode = item.value.setup.widgetCode
    if (item.value.setup.componentLinkage && item.value.setup.componentLinkage.length) {
      setComponentLinkage({
        index,
        widgetId: item.value.widgetId,
        linkageArr: item.value.setup.componentLinkage
      })
    }
  })

  // 4. 渲染组件：renderKey 变化让组件整体重建、重新取数
  playEntrance.value = entrancePending
  entrancePending = false
  widgets.value = content.widgets
  // renderKey 必须递增：每次取数解析出的是新组件数组，key 只用 index 时 Vue 复用旧实例，而组件只在 setup、onMounted 里
  // 取数、登记联动监听（listenLinkageMessage 按登记时的联动配置）、绑定图表点击、启动组件定时刷新，复用就不会按新设计重新取数，
  // 联动也停在旧配置。通知组件按组件编号保持实例（见 getWidgetKey）
  renderKey.value++
  // 换上新组件后再缩放：宽度自适应改写的是新组件的坐标，组件按改写后的坐标创建
  layoutRatio = 0
  setScale()

  // 5. 定时刷新：原地重新取数，不整页 reload（匿名分享页的令牌只在内存里，reload 会丢）
  scheduleRefresh()
}

/**
 * 窗口缩放：下一帧重新计算缩放比例，同一帧内的多次缩放只算一次。
 * 不用防抖：被嵌入内联框架时，设计器里连续拖动框架大小会不停触发缩放，防抖要等停手后才跟上
 */
function onWindowResize() {
  if (resizeFrame !== null) {
    return
  }
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = null
    setScale()
  })
}

/**
 * 按当前尺寸和适配方式缩放，外层按缩放后的尺寸占位（居中，空白为大屏背景色）：
 * 等比居中取查看区宽、高两个比例中较小的；定宽滚动按查看区宽度、定高滚动按查看区高度等比缩放，超出的方向滚动；
 * 拉伸铺满时宽、高分别铺满窗口；宽度自适应不缩放，画布宽度为查看区宽度，组件横向坐标按比例伸缩（见 layoutRatio）。
 * 定宽、定高、宽度自适应出现滚动条后查看区的可用宽、高会变小，下一帧按出现滚动条后的尺寸再算一次（只补一次，不反复）
 */
function setScale(settle = true) {
  const { width, height } = dashboard.value
  const viewer = viewerRef.value
  if (!width || !height || !viewer) {
    return
  }
  let scale: number
  let scaleY: number
  let canvasWidth = width
  switch (fitMode.value) {
    case AJ_DASHBOARD_FIT_MODE.FLUID:
      canvasWidth = viewer.clientWidth
      scale = 1
      scaleY = 1
      break
    case AJ_DASHBOARD_FIT_MODE.FILL:
      // 内嵌时铺满容器，全屏路由铺满窗口
      scale = (props.embedded ? viewer.clientWidth : window.innerWidth) / width
      scaleY = (props.embedded ? viewer.clientHeight : window.innerHeight) / height
      break
    case AJ_DASHBOARD_FIT_MODE.WIDTH:
      scale = viewer.clientWidth / width
      scaleY = scale
      break
    case AJ_DASHBOARD_FIT_MODE.HEIGHT:
      scale = viewer.clientHeight / height
      scaleY = scale
      break
    default:
      scale = Math.min(viewer.clientWidth / width, viewer.clientHeight / height)
      scaleY = scale
  }
  bigScreenStyle.value.width = canvasWidth + 'px'
  bigScreenStyle.value.transform = 'scale(' + scale + ',' + scaleY + ')'
  wrapStyle.value = { width: canvasWidth * scale + 'px', height: height * scaleY + 'px' }
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.FLUID) {
    const ratio = canvasWidth / width
    if (!layoutRatio) {
      layoutWidgets(ratio)
      layoutRatio = ratio
    }
    fluidScale.value = ratio / layoutRatio
  } else {
    if (layoutRatio) {
      layoutWidgets(1)
    }
    layoutRatio = 0
    fluidScale.value = 1
  }
  if (
    settle &&
    (fitMode.value === AJ_DASHBOARD_FIT_MODE.WIDTH ||
      fitMode.value === AJ_DASHBOARD_FIT_MODE.HEIGHT ||
      fitMode.value === AJ_DASHBOARD_FIT_MODE.FLUID)
  ) {
    requestAnimationFrame(() => setScale(false))
  }
}

// 宽度自适应前组件的左边距、宽度（设计值），键为组件的坐标对象；定时刷新换上的新组件按新数据重新记
const designPositions = new WeakMap<Record<string, any>, { left: number; width: number }>()
// 宽度自适应：组件数据里的左边距、宽度已按这个比例改写（0 为设计值）。换上组件时改写，组件按它创建，
// 图表、二维码、形状等用到坐标宽度的都按实际宽度布局；改写组件数据会让组件重新取数，所以之后窗口宽度变化不再改写，
// 只按 fluidScale（当前比例 / 已改写的比例）用样式伸缩左边距、宽度（见 WidgetView），下次换上组件时再按当前比例改写
let layoutRatio = 0
const fluidScale = ref(1)

/** 按比例改写组件的左边距、宽度（ratio 为 1 时还原设计值）；上边距、高度、字号不变 */
function layoutWidgets(ratio: number) {
  widgets.value.forEach((widget) => {
    const position = widget.value && widget.value.position
    if (!position) {
      return
    }
    let design = designPositions.get(position)
    if (!design) {
      design = { left: Number(position.left) || 0, width: Number(position.width) || 0 }
      designPositions.set(position, design)
    }
    position.left = design.left * ratio
    position.width = design.width * ratio
  })
}

/** 同一页面改了查询参数 ajDashboardFit（不重建页面）：按新的适配方式重新缩放 */
watch(fitMode, () => nextTick(() => setScale()))

// 匿名分享：取数前切到令牌接口
if (props.shareToken) {
  setShareAccessToken(props.shareToken)
}

/**
 * 同一页面换了大屏（路由参数 reportCode 变化时页面不重建）：停掉旧大屏的定时刷新、清掉旧画布，取新大屏。
 * 离开页面（路由先变、页面后卸载）或参数里去掉了 reportCode：同样停刷新、清画布，丢弃进行中的取数，不发无效的取大屏请求
 */
watch(getReportCode, (reportCode) => {
  if (!hasPermission) {
    return
  }
  if (refreshTimer) {
    clearTimeout(refreshTimer)
  }
  refreshTimer = null
  dashboard.value = {}
  widgets.value = []
  entrancePending = true
  resetLinkage()
  if (!reportCode) {
    dashboardRequest = null
    return
  }
  getData()
})

/** 初始化 */
onMounted(() => {
  if (!hasPermission) {
    return
  }
  getData()
  window.addEventListener('resize', onWindowResize)
})

/** 卸载 */
onBeforeUnmount(() => {
  dashboardRequest = null // 卸载前发出的取数返回后，不再渲染、不再安排定时刷新
  window.removeEventListener('resize', onWindowResize)
  if (resizeFrame !== null) {
    cancelAnimationFrame(resizeFrame)
  }
  if (refreshTimer) {
    clearTimeout(refreshTimer)
  }
  resizeFrame = null
  refreshTimer = null
  if (props.shareToken) {
    clearShareAccessToken()
  }
  resetLinkage()
})
</script>

<template>
  <!-- 画布外层用 m-auto 居中：内容超出（定宽、定高滚动）时外边距归零，滚动条能到达画布的每一边 -->
  <div
    ref="viewerRef"
    class="aj-dashboard-viewer wh-full flex text-center"
    :class="viewerOverflowClass"
    :data-fit-mode="fitMode"
    :style="{ backgroundColor: dashboard.backgroundColor }"
  >
    <el-result
      v-if="!hasPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      sub-title="当前账号没有查看大屏的权限（report:aj:dashboard:query）"
    />
    <!-- 外层按缩放后的尺寸占位，内层保留设计尺寸、用 transform 缩放：避免按设计尺寸占位产生滚动条和白边 -->
    <div v-else class="m-auto shrink-0 overflow-hidden" :style="wrapStyle">
      <div :style="bigScreenStyle">
        <Widget
          v-for="(widget, index) in widgets"
          :key="getWidgetKey(widget, index)"
          v-model:value="widget.value"
          :index="index"
          :type="widget.type"
          :entrance="playEntrance"
          :fluid-scale="fluidScale"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 查看器是无布局的独立页，宿主没有给它设置字体时西文和数字会退回衬线体 */
.aj-dashboard-viewer {
  font-family:
    'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial,
    sans-serif;
}
</style>
