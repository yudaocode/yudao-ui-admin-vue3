export const MIN_PASSWORD_LENGTH = 4 // 访问密码、查询密码的最小长度，与服务端一致

/** 获取访问密码、查询密码的错误提示，空串表示可以使用；留空表示不设置或不修改，由调用方判断是否必填 */
export function getPasswordError(password?: string): string {
  return password && password.length < MIN_PASSWORD_LENGTH
    ? `密码长度不能少于 ${MIN_PASSWORD_LENGTH} 位`
    : ''
}
