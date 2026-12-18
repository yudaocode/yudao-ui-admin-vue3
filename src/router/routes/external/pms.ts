const routes: AppRouteRecordRaw[] = [
  {
    path: '/pms/kb/document/share/:token',
    component: () => import('@/views/pms/kb/document/share/index.vue'),
    name: 'PmsKnowledgeDocumentShare',
    meta: {
      hidden: true,
      title: '知识文档分享',
      noTagsView: true
    }
  }
] // PMS 知识文档公开分享页：不含布局、免登录访问

export default routes
