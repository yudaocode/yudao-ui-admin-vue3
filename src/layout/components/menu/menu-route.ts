import { isHttpUrl } from '@/utils'
import { getRootPath } from '@/utils/layout'
import { resolveDynamicPath } from '@/utils/route-params'
import { pathResolve } from '@/utils/router-helper'

/** 把相对菜单路径转为绝对路径，外链原样返回 */
export const normalizeMenuTargetPath = (targetPath: string): string => {
  if (!targetPath || isHttpUrl(targetPath)) {
    return targetPath
  }
  return targetPath.startsWith('/') ? targetPath : pathResolve('/', targetPath)
}

/** 按路径查找菜单路由及其完整路径 */
export const findRouteByPath = (
  routes: AppRouteRecordRaw[],
  targetPath: string,
  parentPath = '/',
  preferChild = true
): { fullPath: string; route: AppRouteRecordRaw } | undefined => {
  for (const route of routes) {
    const fullPath = isHttpUrl(route.path) ? route.path : pathResolve(parentPath, route.path)
    const resolvedFullPath = resolveDynamicPath(fullPath, route.meta?.params as Record<string, any>)
    if (fullPath === targetPath || resolvedFullPath === targetPath) {
      const child = preferChild
        ? findRouteByPath(route.children || [], targetPath, fullPath, preferChild)
        : undefined
      if (child) {
        return child
      }
      return {
        fullPath: resolvedFullPath,
        route
      }
    }
    const child = route.children?.length
      ? findRouteByPath(route.children, targetPath, fullPath, preferChild)
      : undefined
    if (child) {
      return child
    }
  }
}

/** 获取路径所属的一级菜单路由 */
export const getRootMenuRoute = (
  routes: AppRouteRecordRaw[],
  targetPath: string
): { fullPath: string; route: AppRouteRecordRaw } | undefined => {
  const normalizedPath = normalizeMenuTargetPath(targetPath)
  for (const route of routes) {
    if (route.meta?.hidden) {
      continue
    }
    const fullPath = isHttpUrl(route.path) ? route.path : pathResolve('/', route.path)
    const resolvedFullPath = resolveDynamicPath(fullPath, route.meta?.params as Record<string, any>)
    if (
      resolvedFullPath === normalizedPath ||
      (resolvedFullPath !== '/' && normalizedPath.startsWith(`${resolvedFullPath}/`)) ||
      findRouteByPath(route.children || [], normalizedPath, fullPath)
    ) {
      return {
        fullPath: resolvedFullPath,
        route
      }
    }
  }
}

/** 获取一级菜单的激活路径 */
export const getRootMenuActivePath = (routes: AppRouteRecordRaw[], targetPath: string): string => {
  return (
    getRootMenuRoute(routes, targetPath)?.fullPath ||
    getRootPath(normalizeMenuTargetPath(targetPath))
  )
}
