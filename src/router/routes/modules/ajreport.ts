const routes: AppRouteRecordRaw[] = [
  {
    path: '/report/aj/dashboard/designer',
    component: () => import('@/views/report/ajreport/dashboard/designer/index.vue'),
    name: 'ReportAjDashboardDesigner',
    meta: {
      hidden: true,
      title: '大屏设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/dashboard/viewer',
    component: () => import('@/views/report/ajreport/dashboard/viewer/index.vue'),
    name: 'ReportAjDashboardViewer',
    meta: {
      hidden: true,
      title: '大屏预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/excel/designer',
    component: () => import('@/views/report/ajreport/document/excel/designer/index.vue'),
    name: 'ReportAjExcelDesigner',
    meta: {
      hidden: true,
      title: 'Excel 报表设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/excel/viewer',
    component: () => import('@/views/report/ajreport/document/excel/viewer/index.vue'),
    name: 'ReportAjExcelViewer',
    meta: {
      hidden: true,
      title: 'Excel 报表预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/word/designer',
    component: () => import('@/views/report/ajreport/document/word/designer/index.vue'),
    name: 'ReportAjWordDesigner',
    meta: {
      hidden: true,
      title: 'Word 报表设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/word/viewer',
    component: () => import('@/views/report/ajreport/document/word/viewer/index.vue'),
    name: 'ReportAjWordViewer',
    meta: {
      hidden: true,
      title: 'Word 报表预览',
      noTagsView: true,
      noCache: true
    }
  },
  // DONE @AI：pdf 是不是也改成 PDF 报表噢？套打有点怪；（已改：标题改为「PDF 报表设计器」「PDF 报表预览」，路径与路由名不变）
  {
    path: '/report/aj/document/pdf/designer',
    component: () => import('@/views/report/ajreport/document/pdf/designer/index.vue'),
    name: 'ReportAjPdfDesigner',
    meta: {
      hidden: true,
      title: 'PDF 报表设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/pdf/viewer',
    component: () => import('@/views/report/ajreport/document/pdf/viewer/index.vue'),
    name: 'ReportAjPdfViewer',
    meta: {
      hidden: true,
      title: 'PDF 报表预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/print/designer',
    component: () => import('@/views/report/ajreport/print/designer/index.vue'),
    name: 'ReportAjPrintDesigner',
    meta: {
      hidden: true,
      title: '打印模板设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/print/viewer',
    component: () => import('@/views/report/ajreport/print/viewer/index.vue'),
    name: 'ReportAjPrintViewer',
    meta: {
      hidden: true,
      title: '打印模板预览',
      noTagsView: true,
      noCache: true
    }
  }
]

export default routes
