import { Layout } from '@/utils/router-helper'

// TODO DONE @AI：先讨论：项目里，到底使用 ?id=? 居多？还是 path 作为参数？需要形成一个规范；已确认隐藏路由统一使用 ?id= 传参，本文件 3 个路由及跳转均已调整
// TODO DONE @AI：编辑界面，一般使用 form 还是 edit 还是怎么样？；已确认统一使用 form，课程编排页改为 course/form/index.vue
const routes: AppRouteRecordRaw[] = [
  {
    path: '/lms',
    component: Layout,
    name: 'LmsCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'course/form',
        name: 'LmsCourseForm',
        meta: {
          title: '课程编排',
          noCache: true,
          hidden: true,
          activeMenu: '/lms/course/list'
        },
        component: () => import('@/views/lms/course/form/index.vue')
      },
      {
        path: 'course/preview',
        name: 'LmsCoursePreview',
        meta: {
          title: '课程预览',
          noCache: true,
          hidden: true,
          activeMenu: '/lms/course/list'
        },
        component: () => import('@/views/lms/course/preview/index.vue')
      },
      {
        path: 'portal/learn',
        name: 'LmsPortalLearn',
        meta: {
          title: '课时学习',
          noCache: true,
          hidden: true,
          activeMenu: '/lms/portal/course'
        },
        component: () => import('@/views/lms/portal/learn/index.vue')
      }
    ]
  }
]

export default routes
