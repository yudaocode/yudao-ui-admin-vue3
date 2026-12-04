import type { InjectionKey } from 'vue'

/**
 * 当前这张大屏的编码，由设计器（designer/composables/usePersist.ts，取自路由）和查看器（viewer/index.vue 的 getReportCode()，
 * 可能来自 props 而不是路由）提供，组件取数（widgets/useWidget.ts）注入后随登录态取数请求发给服务端：
 * /report/aj/dashboard/get-data、get-data-page 的请求体必须带 reportCode，不带会被拒绝。匿名分享取数不带。
 * 提供的是取值函数，编码变化（查看器 props 变化）后取数用到的始终是最新值。
 */
export const DASHBOARD_REPORT_CODE_KEY: InjectionKey<() => string | undefined> = Symbol(
  'ajDashboardReportCode'
)
