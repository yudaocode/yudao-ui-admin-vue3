<!--
 * @Descripttion: 大屏设计器 -- 预览
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-5-6 11:04:24
 *
 * 属性（均可选，供匿名分享页复用）：
 *   shareToken：分享访问令牌；传了就不做权限检查，创建时调 setShareAccessToken，卸载时 clearShareAccessToken，
 *               取数改走匿名接口（见 components/core/data/shareAccess.ts）
 *   reportCode：大屏编码；不传时取路由参数 reportCode
 * 查询参数（可选）：
 *   ajDashboardFit=fill：宽、高分别缩放铺满窗口（可能拉伸）；不带时按宽度等比缩放。只控制本次查看，不保存
 !-->
<template>
  <div class="aj-dashboard-viewer wh-full text-center" :class="{ 'overflow-hidden': fill }">
    <el-result
      v-if="!hasPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      sub-title="当前账号没有查看大屏的权限（report:aj:dashboard:query）"
    />
    <div v-else :style="bigScreenStyle">
      <Widget
        v-for="(widget, index) in widgets"
        :key="getWidgetKey(widget, index)"
        v-model:value="widget.value"
        :index="index"
        :type="widget.type"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import Widget from './WidgetView.vue'
import {
  getDashboard,
  setShareAccessToken,
  clearShareAccessToken
} from '@/views/report/ajreport/dashboard/components/core/data/shareAccess'
import {
  resetLinkage,
  setComponentLinkage
} from '@/views/report/ajreport/dashboard/components/core/linkage/linkageState'
import { checkPermi } from '@/utils/permission'
import {
  AJ_DASHBOARD_FIT_FILL,
  AJ_DASHBOARD_FIT_QUERY
} from '@/views/report/ajreport/utils/constants'
import '../components/styles/iconfont.scss'

defineOptions({ name: 'AjDashboardViewer' })

const props = defineProps({
  shareToken: {
    type: String,
    default: ''
  },
  reportCode: {
    type: String,
    default: ''
  }
})

const route = useRoute()

// 匿名分享访问由令牌控制，不检查登录权限；否则需要 query 或 design 权限
const hasPermission = props.shareToken
  ? true
  : checkPermi(['report:aj:dashboard:query', 'report:aj:dashboard:design'])
// 铺满：查询参数 ajDashboardFit=fill 时宽、高分别铺满窗口；默认按宽度等比缩放
const fill = route.query[AJ_DASHBOARD_FIT_QUERY] === AJ_DASHBOARD_FIT_FILL
const bigScreenStyle = ref<Record<string, any>>({})
const dashboard = ref<Record<string, any>>({})
const widgets = ref<any[]>([])
const renderKey = ref(0) // 定时刷新时递增，让组件重新创建、重新取数

/** 大屏编码：属性优先，否则取路由参数 */
const getReportCode = () => props.reportCode || (route.query.reportCode as string)

/**
 * 组件的 key：定时刷新时 renderKey 递增，组件整体重建、重新取数。
 * 通知组件（有组件编号时）按当前大屏 + 组件编号保持实例，刷新时只更新数据，已弹出的通知不重复弹出；
 * 切换大屏、离开页面时照常卸载、清理
 */
const getWidgetKey = (widget: Record<string, any>, index: number) =>
  widget.type === 'widget-notification' && widget.value?.widgetId
    ? `notification-${getReportCode()}-${widget.value.widgetId}`
    : `${renderKey.value}-${index}`

let refreshTimer: ReturnType<typeof setTimeout> | null = null // 定时刷新
let resizeTimer: ReturnType<typeof setTimeout> | null = null // 窗口缩放防抖

/** 取大屏详情并渲染；设置了刷新间隔时，到点再取一次 */
const getData = async () => {
  // 1. 取大屏详情：匿名分享走令牌接口，后台预览按 reportCode 取
  let data
  try {
    data = await getDashboard(getReportCode())
  } catch {
    // 失败时宿主请求封装已提示，匿名分享由分享页处理；页面停在原状态
    return
  }
  const value = (data && data.dashboard) || null
  if (!value) return
  dashboard.value = value

  // 2. 画布样式：按页面宽度等比缩放
  const ratioEquipment = document.body.clientWidth / value.width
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
    transform: `scale(${ratioEquipment}, ${ratioEquipment})`,
    'transform-origin': '0 0'
  }
  if (fill) {
    setScale()
  }

  // 3. 联动配置：重新取数（定时刷新）时先清掉旧的；旧组件的联动监听随 renderKey 换新、旧组件卸载时各自移除
  resetLinkage()
  ;(value.widgets || []).forEach((item, index) => {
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
  widgets.value = value.widgets || []
  renderKey.value++

  // 5. 定时刷新：原地重新取数，不整页 reload（匿名分享页的令牌只在内存里，reload 会丢）
  if (refreshTimer) clearTimeout(refreshTimer)
  refreshTimer = null
  if (value.refreshSeconds > 0) {
    refreshTimer = setTimeout(() => {
      getData()
    }, value.refreshSeconds * 1000)
  }
}

/** 窗口缩放：防抖后重新计算缩放比例 */
const onWindowResize = () => {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    resizeTimer = null
    setScale()
  }, 500)
}

/** 宽度铺满窗口，高度按相同比例缩放（允许超出屏幕高度）；铺满时高度也单独铺满窗口 */
const setScale = () => {
  const scale = window.innerWidth / dashboard.value.width
  const scaleY = fill ? window.innerHeight / dashboard.value.height : scale
  bigScreenStyle.value.transform = 'scale(' + scale + ',' + scaleY + ')'
}

// 匿名分享：取数前切到令牌接口
if (props.shareToken) {
  setShareAccessToken(props.shareToken)
}

onMounted(() => {
  if (!hasPermission) return
  getData()
  window.addEventListener('resize', onWindowResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onWindowResize)
  if (resizeTimer) clearTimeout(resizeTimer)
  if (refreshTimer) clearTimeout(refreshTimer)
  resizeTimer = null
  refreshTimer = null
  if (props.shareToken) {
    clearShareAccessToken()
  }
  resetLinkage()
})
</script>

<style scoped lang="scss">
/* 查看器是无布局的独立页，宿主没有给它设置字体时西文和数字会退回衬线体 */
.aj-dashboard-viewer {
  font-family:
    'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial,
    sans-serif;
}
</style>
