const routes: AppRouteRecordRaw[] = [
  {
    path: '/report/aj/share-link/:shareCode',
    component: () => import('@/views/report/ajreport/share/link/index.vue'),
    name: 'ReportAjShareLink',
    meta: {
      hidden: true,
      title: '报表分享',
      noTagsView: true,
      noCache: true
    }
  }
] // AJ 报表匿名分享页：不含布局、免登录访问

export default routes
