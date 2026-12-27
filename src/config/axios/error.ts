/** 获取业务错误码；网络异常等非业务错误返回 undefined */
export function getErrorCode(error: unknown): number | undefined {
  const code = (error as { code?: unknown } | null)?.code
  return typeof code === 'number' ? code : undefined
}

/** 获取提示文案；非业务错误的原始信息对填写人没有帮助，使用兜底文案 */
export function getErrorMessage(error: unknown, fallback: string): string {
  return getErrorCode(error) !== undefined && error instanceof Error && error.message
    ? error.message
    : fallback
}
