<!--
 * @Descripttion: 大屏设计器 -- 预览
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-5-6 11:04:24
 *
 * 属性（均可选，供匿名分享页复用）：
 *   shareToken：分享访问令牌；传了就不做权限检查，创建时调 setShareAccessToken，卸载时 clearShareAccessToken，
 *               取数改走匿名接口（见 designer/support/api.js）
 *   reportCode：大屏编码；不传时取路由参数 reportCode
 !-->
<template>
  <div class="aj-dashboard-viewer wh-full text-center">
    <el-result
      v-if="!hasPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      sub-title="当前账号没有查看大屏的权限（report:aj-dashboard:query）"
    />
    <div v-else :style="bigScreenStyle">
      <Widget
        v-for="(widget, index) in widgets"
        :key="renderKey + '-' + index"
        v-model:value="widget.value"
        :index="index"
        :type="widget.type"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：编码写法，是不是回到 vue3 更合理的？DONE：V0 改成 <script setup>；两个属性、权限判断、令牌的设置与清除、定时刷新和窗口缩放都不变
import Widget from '../designer/widget/temp.vue'
import {
  getDashboard,
  setShareAccessToken,
  clearShareAccessToken
} from '@/views/report/ajreport/dashboard/designer/support/api'
// TODO @AI：在 vue3 里（之前是从 vue2 迁移的），eventbus 是个好的选择么？（先讨论噢，回复这里；）DONE：联动是运行时才确定谁连谁的多对多广播，用事件总线合适；已改用宿主 useEmitt（R2），各组件卸载时只移除自己的回调，这里不再清总线
import { designerStore } from '@/views/report/ajreport/dashboard/designer/support/store'
import { checkPermi } from '@/utils/permission'
import '../designer/styles/iconfont.scss'
// TODO @AI：“./styles/viewer.scss”可以去掉 么？unocss 掉？（先讨论，回复再这里？）DONE：U1 去掉，.layout 和 .no-permission 改成模板上的类（wh-full text-center、w-full），没有使用的 .bottom-text 删除；字体声明留在本文件的样式块里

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
  : checkPermi(['report:aj-dashboard:query', 'report:aj-dashboard:design'])
const bigScreenStyle = ref<Record<string, any>>({})
const dashboard = ref<Record<string, any>>({})
const widgets = ref<any[]>([])
const renderKey = ref(0) // 定时刷新时递增，让组件重新创建、重新取数

let refreshTimer: ReturnType<typeof setTimeout> | null = null // 定时刷新
let resizeTimer: ReturnType<typeof setTimeout> | null = null // 窗口缩放防抖

/** 取大屏详情并渲染；设置了刷新间隔时，到点再取一次 */
const getData = async () => {
  // TODO @AI：方法内注释；DONE：V0 按步骤补了 1 到 5 的方法内注释
  // 1. 取大屏详情：匿名分享走令牌接口，后台预览按 reportCode 取
  const reportCode = props.reportCode || (route.query.reportCode as string)
  let data
  try {
    data = await getDashboard(reportCode)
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

  // 3. 联动配置：重新取数（定时刷新）时先清掉旧的；旧组件的联动监听随 renderKey 换新、旧组件卸载时各自移除
  designerStore.reset()
  ;(value.widgets || []).forEach((item, index) => {
    item.value.widgetId = item.value.setup.widgetId
    item.value.widgetCode = item.value.setup.widgetCode
    if (item.value.setup.componentLinkage && item.value.setup.componentLinkage.length) {
      designerStore.commit('SET_ALL_COMPONENT_LINKAGE', {
        index,
        widgetId: item.value.widgetId,
        linkageArr: item.value.setup.componentLinkage
      })
    }
  })

  // 4. 渲染组件：renderKey 变化让组件整体重建、重新取数
  widgets.value = value.widgets || []
  renderKey.value++

  // 5. 定时刷新（源是整页 reload；匿名分享页的令牌只在内存里，reload 会丢，所以改为原地重新取数）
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

/** 宽度铺满窗口，高度按相同比例缩放（允许超出屏幕高度） */
const setScale = () => {
  const scale = window.innerWidth / dashboard.value.width
  bigScreenStyle.value.transform = 'scale(' + scale + ',' + scale + ')'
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
  designerStore.reset()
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
