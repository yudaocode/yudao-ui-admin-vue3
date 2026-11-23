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
  <div class="layout aj-dashboard-viewer">
    <el-result
      v-if="!hasPermission"
      class="no-permission"
      icon="warning"
      title="无权限"
      sub-title="当前账号没有查看大屏的权限（report:aj-dashboard:query）"
    />
    <div v-else :style="bigScreenStyle">
      <widget
        v-for="(widget, index) in widgets"
        :key="renderKey + '-' + index"
        v-model:value="widget.value"
        :index="index"
        :type="widget.type"
      />
    </div>
  </div>
</template>

<script>
// TODO @AI：编码写法，是不是回到 vue3 更合理的？
import widget from '../designer/widget/temp.vue'
import {
  getDashboard,
  setShareAccessToken,
  clearShareAccessToken
} from '@/views/report/ajreport/dashboard/designer/support/api'
// TODO @AI：在 vue3 里（之前是从 vue2 迁移的），eventbus 是个好的选择么？（先讨论噢，回复这里；）
import { eventBus } from '@/views/report/ajreport/dashboard/designer/support/eventBus'
import { designerStore } from '@/views/report/ajreport/dashboard/designer/support/store'
import { checkPermi } from '@/utils/permission'
import '../designer/styles/iconfont.scss'
// TODO @AI：“./styles/viewer.scss”可以去掉 么？unocss 掉？（先讨论，回复再这里？）
import './styles/viewer.scss'

export default {
  name: 'AjDashboardViewer',
  components: {
    widget
  },
  props: {
    shareToken: {
      type: String,
      default: ''
    },
    reportCode: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      // 匿名分享访问由令牌控制，不检查登录权限；否则需要 query 或 design 权限
      hasPermission: this.shareToken
        ? true
        : checkPermi(['report:aj-dashboard:query', 'report:aj-dashboard:design']),
      bigScreenStyle: {},
      dashboard: {},
      widgets: [],
      renderKey: 0, // 定时刷新时递增，让组件重新创建、重新取数
      refreshTimer: null, // 定时刷新
      resizeTimer: null // 窗口缩放防抖
    }
  },
  created() {
    if (this.shareToken) {
      setShareAccessToken(this.shareToken)
    }
  },
  mounted() {
    if (!this.hasPermission) return
    this.getData()
    window.addEventListener('resize', this.onWindowResize)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.onWindowResize)
    if (this.resizeTimer) clearTimeout(this.resizeTimer)
    if (this.refreshTimer) clearTimeout(this.refreshTimer)
    this.resizeTimer = null
    this.refreshTimer = null
    if (this.shareToken) {
      clearShareAccessToken()
    }
    eventBus.reset()
    designerStore.reset()
  },
  methods: {
    async getData() {
      // TODO @AI：方法内注释；
      const reportCode = this.reportCode || this.$route.query.reportCode
      let data
      try {
        data = await getDashboard(reportCode)
      } catch {
        // 失败时宿主请求封装已提示，匿名分享由分享页处理；页面停在原状态
        return
      }
      const dashboard = (data && data.dashboard) || null
      if (!dashboard) return
      this.dashboard = dashboard
      const equipment = document.body.clientWidth
      const ratioEquipment = equipment / dashboard.width
      this.bigScreenStyle = {
        width: dashboard.width + 'px',
        height: dashboard.height + 'px',
        'background-color': dashboard.backgroundColor,
        'background-image': 'url(' + dashboard.backgroundImageUrl + ')',
        'background-position': '0% 0%',
        'background-size': '100% 100%',
        'background-repeat': 'initial',
        'background-attachment': 'initial',
        'background-origin': 'initial',
        'background-clip': 'initial',
        transform: `scale(${ratioEquipment}, ${ratioEquipment})`,
        'transform-origin': '0 0'
      }
      // 重新取数（定时刷新）时先清掉旧的联动监听和配置
      eventBus.reset()
      designerStore.reset()
      ;(dashboard.widgets || []).forEach((item, index) => {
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
      this.widgets = dashboard.widgets || []
      this.renderKey++

      // 定时刷新（源是整页 reload；匿名分享页的令牌只在内存里，reload 会丢，所以改为原地重新取数）
      if (this.refreshTimer) clearTimeout(this.refreshTimer)
      this.refreshTimer = null
      if (dashboard.refreshSeconds > 0) {
        this.refreshTimer = setTimeout(() => {
          this.getData()
        }, dashboard.refreshSeconds * 1000)
      }
    },
    // 窗口缩放：防抖后重新计算缩放比例
    onWindowResize() {
      if (this.resizeTimer) clearTimeout(this.resizeTimer)
      this.resizeTimer = setTimeout(() => {
        this.resizeTimer = null
        this.setScale()
      }, 500)
    },
    setScale() {
      const scale = this.getScale()
      this.bigScreenStyle.transform = 'scale(' + scale.scalex + ',' + scale.scaley + ')'
    },
    getScale() {
      let width = this.dashboard.width
      // 固定宽度比例
      const scalex = window.innerWidth / width
      // 高度按相同比例缩放，但允许超出屏幕高度
      const scaley = scalex
      return {
        scalex,
        scaley
      }
    }
  }
}
</script>
