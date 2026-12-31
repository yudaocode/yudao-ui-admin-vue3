import { config } from '@/config/axios/config'
import { createRequest } from '@/config/axios/createRequest'
import errorCode from '@/config/axios/errorCode'

/** 免登分享的业务错误，由页面自行提示 */
class ShareRequestError extends Error {
  readonly code: number // 业务错误码

  constructor(message: string, code: number) {
    super(message)
    this.name = 'ShareRequestError'
    this.code = code
  }
}

/** 免登分享的请求客户端：不携带后台登录令牌与租户，不刷新令牌，也不弹出重新登录 */
export const shareRequest = createRequest({
  axiosConfig: {
    baseURL: config.base_url,
    timeout: config.request_timeout,
    withCredentials: false
  },
  transformResponse: ({ data: result }) => {
    if (result?.code !== 0) {
      const code = Number(result?.code ?? 500)
      throw new ShareRequestError(result?.msg || errorCode[code] || errorCode.default, code)
    }
    return result.data
  }
})

/** 构建访问凭证的请求头；凭证由各场景的 verify 接口签发，只随当前请求发送 */
export const buildShareHeaders = (shareToken: string) => ({ 'Share-Token': shareToken })
