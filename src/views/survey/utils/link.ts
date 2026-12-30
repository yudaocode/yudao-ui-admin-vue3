import type { Router } from 'vue-router'

/** 获取路由对应的完整地址，兼容站点部署在子路径与哈希路由 */
function resolveUrl(
  router: Router,
  name: string,
  params: Record<string, number | string>,
  query?: Record<string, number | string>
): string {
  return new URL(router.resolve({ name, params, query }).href, window.location.href).href
}

/**
 * 获取公开填报链接
 *
 * @param query 附加参数，参数名参见 SurveyShareParamEnum 枚举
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
  return resolveUrl(router, 'SurveyShareQuery', { queryCode })
}

/** 获取带参查询链接的模板，参数值为占位文字，替换后打开即可直达查询结果 */
export function getSurveyQueryTemplateUrl(
  router: Router,
  queryCode: string,
  conditionKeys: string[],
  hasPassword: boolean
): string {
  const params = conditionKeys.map((key) => `${key}=请输入值`)
  if (hasPassword) {
    params.push('password=查询密码')
  }
  // 直接拼接，避免占位文字被编码后难以辨认
  return `${getSurveyQueryUrl(router, queryCode)}?${params.join('&')}`
}

/** 获取公开统计报表链接 */
export function getSurveyReportUrl(router: Router, code: string): string {
  return resolveUrl(router, 'SurveyShareReport', { code })
}

/** 获取草稿预览链接 */
export function getSurveyPreviewUrl(router: Router, token: string): string {
  return resolveUrl(router, 'SurveySharePreview', { token })
}

/** 获取内部员工填报链接 */
export function getSurveyFillUrl(router: Router, id: number): string {
  return resolveUrl(router, 'SurveyPortalAnswer', {}, { id })
}

/**
 * 获取打开问卷时进入的页签
 *
 * @param preferData 有权限时是否进入数据页
 * @param hasQueryPermission 是否有答卷查询的菜单权限
 * @returns 没有菜单权限时进入设计页
 */
export function getOpenTab(preferData: boolean, hasQueryPermission: boolean): 'data' | 'design' {
  return preferData && hasQueryPermission ? 'data' : 'design'
}
