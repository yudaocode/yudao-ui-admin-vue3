import type { SurveyShareQueryRespVO } from '@/api/survey/share/query'

import { getSurveyShareQuery, verifySurveyShareQuery } from '@/api/survey/share/query'
import { getErrorCode } from '@/config/axios/error'
import { SurveyShareErrorCodeEnum } from '@/utils/constants'

const TOKEN_CODES: (number | undefined)[] = [
  SurveyShareErrorCodeEnum.PASSWORD_CHANGED,
  SurveyShareErrorCodeEnum.TOKEN_INVALID
] // 访问凭证已失效的错误码

/** 携带访问凭证请求 */
export type RequestByToken = <T>(handler: (shareToken: string) => Promise<T>) => Promise<T>

/**
 * 公开查询的访问凭证，只保存在内存中
 *
 * 密码不正确时服务端同样返回凭证，之后查询不到答卷，因此查到过答卷才算密码正确，否则下次重新验证
 *
 * @param queryCode 查询码
 * @param info 查询页信息
 */
export function useQueryToken(queryCode: string, info: SurveyShareQueryRespVO) {
  const password = ref('') // 输入框中的查询密码，确认正确后清空
  const hasPassword = ref(info.hasPassword) // 是否设置了查询密码，凭证失效后更新
  const verified = ref(false) // 当前凭证是否已确认密码正确
  const passwordRequired = computed(() => hasPassword.value && !verified.value)
  let shareToken = ''

  /** 清除凭证，下次请求时重新验证 */
  function clearToken() {
    shareToken = ''
    verified.value = false
  }

  /** 获取凭证，没有时先换取 */
  async function getToken(): Promise<string> {
    if (!shareToken) {
      const result = await verifySurveyShareQuery({
        queryCode,
        password: hasPassword.value ? password.value : undefined
      })
      shareToken = result.shareToken
    }
    return shareToken
  }

  /** 按是否查到答卷更新凭证：查到时密码正确，不再保留密码；没有查到时可能是密码错误，需要重新验证 */
  function confirmToken(matched: boolean) {
    if (matched) {
      verified.value = true
      password.value = ''
    } else if (passwordRequired.value) {
      clearToken()
    }
  }

  /** 携带访问凭证请求；凭证失效且不需要密码时，自动换取新凭证后重试一次 */
  const requestByToken: RequestByToken = async (handler) => {
    try {
      return await handler(await getToken())
    } catch (error) {
      if (!TOKEN_CODES.includes(getErrorCode(error))) {
        // 密码尚未确认时不沿用凭证，修改密码后重试才会生效
        confirmToken(false)
        throw error
      }
      clearToken()
      password.value = ''
      const { hasPassword: latestHasPassword } = await getSurveyShareQuery(queryCode)
      hasPassword.value = latestHasPassword
      if (latestHasPassword) {
        throw error
      }
      return await handler(await getToken())
    }
  }

  return {
    password,
    passwordRequired,
    getToken,
    confirmToken,
    requestByToken
  }
}
