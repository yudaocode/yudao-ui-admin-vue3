import { Layout } from '@/utils/router-helper'

const routes: AppRouteRecordRaw[] = [
  // 全屏考场：不使用后台布局
  {
    path: '/exam/portal/answer/:answerId(\\d+)',
    name: 'ExamPortalAnswer',
    meta: {
      title: '在线考场',
      noCache: true,
      hidden: true,
      noTagsView: true
    },
    component: () => import('@/views/exam/portal/answer/index.vue')
  },
  {
    path: '/exam',
    component: Layout,
    name: 'ExamCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'manage/paper-compose/:paperId(\\d+)',
        name: 'ExamPaperCompose',
        meta: {
          title: '试卷组卷',
          noCache: true,
          hidden: true,
          activeMenu: '/exam/manage/paper'
        },
        component: () => import('@/views/exam/paper/compose/index.vue')
      },
      {
        path: 'manage/examination-detail/:examinationId(\\d+)',
        name: 'ExamExaminationDetail',
        meta: {
          title: '考试详情',
          noCache: true,
          hidden: true,
          activeMenu: '/exam/manage/examination'
        },
        component: () => import('@/views/exam/examination/detail/index.vue')
      },
      {
        path: 'manage/answer-detail/:answerId(\\d+)',
        name: 'ExamAnswerDetail',
        meta: {
          title: '答卷详情',
          noCache: true,
          hidden: true,
          activeMenu: '/exam/manage/mark'
        },
        component: () => import('@/views/exam/mark/detail/index.vue')
      },
      {
        path: 'portal/practice-do/:bankId(\\d+)',
        name: 'ExamPracticeDo',
        meta: {
          title: '刷题',
          noCache: true,
          hidden: true,
          activeMenu: '/exam/portal/practice'
        },
        component: () => import('@/views/exam/portal/practice/do/index.vue')
      }
    ]
  }
]

export default routes
