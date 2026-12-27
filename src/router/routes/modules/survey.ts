import { Layout } from '@/utils/router-helper'

const routes: AppRouteRecordRaw[] = [
  {
    path: '/survey',
    component: Layout,
    name: 'SurveyDetailRoot',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'survey/detail/:id(\\d+)',
        component: () => import('@/views/survey/survey/detail/index.vue'),
        name: 'SurveyDetail',
        meta: {
          title: '问卷详情',
          viewKey: 'SurveyDetail',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          activeMenu: '/survey/survey'
        }
      },
      {
        path: 'my/answer/:id(\\d+)',
        component: () => import('@/views/survey/my/answer/index.vue'),
        name: 'SurveyMyAnswer',
        meta: {
          title: '填写问卷',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          activeMenu: '/survey/my'
        }
      }
    ]
  }
]

export default routes
