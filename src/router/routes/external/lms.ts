const routes: AppRouteRecordRaw[] = [
  {
    path: '/lms/certificate/verify/:verifyCode',
    name: 'LmsCertificateVerify',
    component: () => import('@/views/lms/certificate/verify/index.vue'),
    meta: { hidden: true, title: '证书验真', noTagsView: true, noCache: true }
  }
]

export default routes
