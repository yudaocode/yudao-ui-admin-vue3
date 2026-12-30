const routes: AppRouteRecordRaw[] = [
  {
    path: '/survey/share/:code',
    component: () => import('@/views/survey/share/index.vue'),
    name: 'SurveyShare',
    meta: {
      hidden: true,
      title: '问卷填写',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/survey/share/query/:queryCode',
    component: () => import('@/views/survey/share/query/index.vue'),
    name: 'SurveyShareQuery',
    meta: {
      hidden: true,
      title: '答卷查询',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/survey/share/report/:code',
    component: () => import('@/views/survey/share/report/index.vue'),
    name: 'SurveyShareReport',
    meta: {
      hidden: true,
      title: '统计报表',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/survey/share/preview/:token',
    component: () => import('@/views/survey/share/preview/index.vue'),
    name: 'SurveySharePreview',
    meta: {
      hidden: true,
      title: '问卷预览',
      noTagsView: true,
      noCache: true
    }
  }
] // 问卷公开填写、查询、统计报表与草稿预览页：不含布局、免登录访问

export default routes
