import { coreRoutes, fallbackNotFoundRoute } from './core'

interface RouteModuleType {
  default: AppRouteRecordRaw[]
}

/** 合并路由模块的默认导出 */
function mergeRouteModules(routeModules: Record<string, RouteModuleType>): AppRouteRecordRaw[] {
  return Object.values(routeModules).flatMap((routeModule) => routeModule.default ?? [])
}

const dynamicRouteFiles = import.meta.glob<RouteModuleType>('./modules/**/*.ts', { eager: true })
const externalRouteFiles = import.meta.glob<RouteModuleType>('./external/**/*.ts', { eager: true })

const dynamicRoutes = mergeRouteModules(dynamicRouteFiles) // 业务模块路由，不经后端菜单生成
const externalRoutes = mergeRouteModules(externalRouteFiles) // 不含布局、免登录访问的匿名分享页

// 静态路由 meta.title 直接写语言 key，由菜单、页签、面包屑、页面标题展示时再翻译，
// 随语言切换更新，不依赖模块加载时 i18n 是否已初始化；中文原文标题原样展示
/**
 * redirect: noredirect        当设置 noredirect 的时候该路由在面包屑导航中不可被点击
 * name:'router-name'          设定路由的名字，一定要填写不然使用<keep-alive>时会出现各种问题
 * meta : {
 hidden: true              当设置 true 的时候该路由不会再侧边栏出现 如404，login等页面(默认 false)

 alwaysShow: true          当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式，
 只有一个时，会将那个子路由当做根路由显示在侧边栏，
 若你想不管路由下面的 children 声明的个数都显示你的根路由，
 你可以设置 alwaysShow: true，这样它就会忽略之前定义的规则，
 一直显示根路由(默认 false)

 title: 'title'            设置该路由在侧边栏和面包屑中展示的名字

 icon: 'svg-name'          设置该路由的图标

 noCache: true             如果设置为true，则不会被 <keep-alive> 缓存(默认 false)

 breadcrumb: false         如果设置为false，则不会在breadcrumb面包屑中显示(默认 true)

 affix: true               如果设置为true，则会一直固定在tag项中(默认 false)

 noTagsView: true          如果设置为true，则不会出现在tag中(默认 false)

 activeMenu: '/dashboard'  显示高亮的路由路径

 followAuth: '/dashboard'  跟随哪个路由进行权限过滤

 canTo: true               设置为true即使hidden为true，也依然可以进行路由跳转(默认 false)
 }
 **/
const routes: AppRouteRecordRaw[] = [
  ...coreRoutes,
  ...externalRoutes,
  ...dynamicRoutes,
  fallbackNotFoundRoute
]

export { routes }
