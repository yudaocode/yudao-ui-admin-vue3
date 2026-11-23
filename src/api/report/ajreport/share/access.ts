import axios from 'axios'
import { config } from '@/config/axios/config'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/**
 * AJ 报表匿名分享访问接口
 *
 * 不使用宿主的请求封装：匿名请求不带登录令牌和租户头，遇到 401 也不能弹出重新登录或跳登录页
 */
const accessClient = axios.create({
  baseURL: config.base_url,
  timeout: AJ_DATA_REQUEST_TIMEOUT,
  withCredentials: false
})

/** 分享信息：只有渲染入口需要的最少字段 */
export interface AjShareAccessInfoVO {
  reportType: string // 报表类型：report_screen 大屏；report_excel Excel
  reportName: string
  passwordRequired: boolean // 是否需要分享码
}

/** 校验通过后的访问令牌 */
export interface AjShareAccessTokenVO {
  accessToken: string
  expiresIn: number // 有效秒数
}

/** 匿名分享接口错误：code 为后端业务码；网络不通、超时等没有收到后端应答时为 NETWORK_ERROR */
export class AjShareAccessApiError extends Error {
  code: number | string

  constructor(code: number | string, message: string) {
    super(message)
    this.name = 'AjShareAccessApiError'
    this.code = code
  }
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

const unwrap = <T>(body: any): T => {
  if (!body || typeof body !== 'object') {
    throw new AjShareAccessApiError('NO_RESPONSE', '分享链接已失效或访问出错')
  }
  if (body.code !== 0 && body.code !== 200) {
    throw new AjShareAccessApiError(body.code, body.msg || '分享链接已失效或访问出错')
  }
  return body.data as T
}

const send = async <T>(option: {
  method: 'GET' | 'POST'
  url: string
  params?: any
  data?: any
}) => {
  let response
  try {
    response = await accessClient.request(option)
  } catch (error: any) {
    const status = error?.response?.status
    throw new AjShareAccessApiError(
      error?.response?.data?.code ?? (status ? status : NETWORK_ERROR_CODE),
      error?.response?.data?.msg || '网络异常，请稍后重试'
    )
  }
  return unwrap<T>(response.data)
}

// 按分享编码取分享信息；不存在、已禁用、已过期时后端统一返回「链接已失效」
export const getShareAccessInfo = async (code: string) => {
  return await send<AjShareAccessInfoVO>({
    method: 'GET',
    url: '/report/aj/share-access/get',
    params: { code }
  })
}

// 校验分享码，换取访问令牌；没有设置分享码的分享，password 传空
export const verifyShareAccess = async (code: string, password?: string) => {
  return await send<AjShareAccessTokenVO>({
    method: 'POST',
    url: '/report/aj/share-access/verify',
    data: { code, password: password || '' }
  })
}

// TODO @AI：感觉 access 有一些，然后其它 ts 里面也有，有点怪；；；
// TODO @芋艿：需要在看看呢；