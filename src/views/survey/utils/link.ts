import type { Router } from 'vue-router'

import type { SurveyAccessVO } from '@/api/survey/survey'

/** 获取路由对应的完整地址，兼容站点部署在子路径与哈希路由 */
function resolveUrl(
  router: Router,
  name: string,
  params: Record<string, number | string>,
  query?: Record<string, string>
): string {
  return new URL(router.resolve({ name, params, query }).href, window.location.href).href
}

/**
 * 获取公开填报链接
 *
 * @param query 附加参数，参数名参见 SurveyShareQueryKeyEnum 枚举
 */
export function getSurveyShareUrl(
  router: Router,
  code: string,
  query?: Record<string, string>
): string {
  return resolveUrl(router, 'SurveyShare', { code }, query)
}

/** 获取公开查询链接 */
export function getSurveyQueryUrl(router: Router, queryCode: string): string {
  return resolveUrl(router, 'SurveyQuery', { queryCode })
}

/** 获取内部员工填报链接 */
export function getSurveyFillUrl(router: Router, id: number): string {
  return resolveUrl(router, 'SurveyMyAnswer', { id })
}

/**
 * 获取打开问卷时进入的页签
 *
 * @param preferData 有权限时是否进入数据页
 * @param hasQueryPermission 是否有答卷查询的菜单权限
 * @returns 问卷数据权限与菜单权限缺少任一项时进入设计页
 */
export function getOpenTab(
  access: SurveyAccessVO,
  preferData: boolean,
  hasQueryPermission: boolean
): 'data' | 'design' {
  return preferData && access.canViewData && hasQueryPermission ? 'data' : 'design'
}
