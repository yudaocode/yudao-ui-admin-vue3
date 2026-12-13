/**
 * 短横线转驼峰，例如 yudao-admin → yudaoAdmin
 */
export function kebabToCamelCase(str: string): string {
  return str
    .split('-')
    .filter(Boolean)
    .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join('')
}

/**
 * 驼峰转短横线，例如 leftMenuBgColor → left-menu-bg-color
 */
export function camelToKebabCase(str: string): string {
  return str.replace(/([A-Z])/g, '-$1').toLowerCase()
}
