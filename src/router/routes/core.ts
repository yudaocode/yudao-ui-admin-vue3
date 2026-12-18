import { Layout } from '@/utils/router-helper'

const coreRoutes: AppRouteRecordRaw[] = [
  {
    path: '/redirect',
    component: Layout,
    name: 'RedirectRoot',
    children: [
      {
        path: '/redirect/:path(.*)',
        name: 'Redirect',
        component: () => import('@/views/redirect/index.vue'),
        meta: {}
      }
    ],
    meta: {
      hidden: true,
      noTagsView: true
    }
  },
  {
    path: '/login',
    component: () => import('@/views/login/index.vue'),
    name: 'Login',
    meta: {
      hidden: true,
      title: 'router.login',
      noTagsView: true
    }
  },
  {
    path: '/sso',
    component: () => import('@/views/login/index.vue'),
    name: 'SSOLogin',
    meta: {
      hidden: true,
      title: 'router.login',
      noTagsView: true
    }
  },
  {
    path: '/social-login',
    component: () => import('@/views/login/social-login.vue'),
    name: 'SocialLogin',
    meta: {
      hidden: true,
      title: 'router.socialLogin',
      noTagsView: true
    }
  }
] // 基本路由：重定向、登录、SSO 与第三方登录

const fallbackNotFoundRoute: AppRouteRecordRaw = {
  path: '/:pathMatch(.*)*',
  component: () => import('@/views/error/404.vue'),
  name: '',
  meta: {
    title: '404',
    hidden: true,
    breadcrumb: false
  }
} // 未匹配路径兜底的 404 页面，注册在全部静态路由之后

export { coreRoutes, fallbackNotFoundRoute }
