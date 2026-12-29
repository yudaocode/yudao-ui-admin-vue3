import { canWriteSurvey } from '@/views/survey/utils'

/** 是否为业务错误，请求层统一以 'error' 拒绝 */
function isBusinessError(error: unknown): boolean {
  return error === 'error'
}

/**
 * 保存失败后，确认编辑权限是否已被取消；网络或系统异常时无法确认，返回 false
 *
 * @param error 保存失败的原因
 * @param query 查询问卷的当前权限
 */
export async function isEditRevoked(
  error: unknown,
  query: () => Promise<{ permissionLevel: number }>
): Promise<boolean> {
  // 网络或系统异常和权限无关，不再查询
  if (!isBusinessError(error)) {
    return false
  }
  try {
    const { permissionLevel } = await query()
    return !canWriteSurvey(permissionLevel)
  } catch (queryError) {
    // 协作者被移除后，查询问卷同样会被拒绝
    return isBusinessError(queryError)
  }
}
