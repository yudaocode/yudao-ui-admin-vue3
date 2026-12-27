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
    path: '/survey/query/:queryCode',
    component: () => import('@/views/survey/query/index.vue'),
    name: 'SurveyQuery',
    meta: {
      hidden: true,
      title: '答卷查询',
      noTagsView: true,
      noCache: true
    }
  }
] // 问卷公开填写与查询页：不含布局、免登录访问

export default routes
