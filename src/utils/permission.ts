import { useUserStoreWithOut } from '@/store/modules/user'

/** 全部操作权限，只认后端实际下发的 permissions */
const ALL_PERMISSION = '*:*:*'
/** 超级管理员角色，只认后端实际下发的 roles */
const SUPER_ADMIN = 'super_admin'

/**
 * 取出请求里的有效项：只保留非空白的字符串，比较时仍用原字符串
 * 非数组、空数组、空串、空白串、非字符串和稀疏数组的空位都不算有效项
 */
function getValidItems(values: unknown): string[] {
  if (!Array.isArray(values)) {
    return []
  }
  return values.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
}

/**
 * 字符权限校验：拥有其中任一权限即可；拥有 *:*:* 时放行任意有效权限
 * @param {string[]} permission 校验值，没有有效项时无权限
 * @returns {Boolean}
 */
export function checkPermi(permission: string[]): boolean {
  const permissions = getValidItems(permission)
  if (permissions.length === 0) {
    return false
  }
  // 调用时再获取 store：模块可能在 setupStore 之前加载，此时还没有激活的 Pinia
  const userPermissions = useUserStoreWithOut().permissions
  return (
    userPermissions.has(ALL_PERMISSION) || permissions.some((item) => userPermissions.has(item))
  )
}

/**
 * 角色权限校验：拥有其中任一角色即可；拥有 super_admin 时放行任意有效角色
 * @param {string[]} value 校验值，没有有效项时无权限
 * @returns {Boolean}
 */
export function checkRole(value: string[]): boolean {
  const roles = getValidItems(value)
  if (roles.length === 0) {
    // 翻译在报错时再取：模块顶层获取可能早于 setupI18n，只能拿到原样返回 key 的函数
    const { t } = useI18n()
    console.error(t('permission.hasRole'))
    return false
  }
  const userRoles: string[] = useUserStoreWithOut().roles || []
  return userRoles.includes(SUPER_ADMIN) || roles.some((role) => userRoles.includes(role))
}
