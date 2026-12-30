import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import axios from 'axios'
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import qs from 'qs'

import { config } from '@/config/axios/config'
import {
  getAccessToken,
  getRefreshToken,
  getTenantId,
  getVisitTenantId,
  removeToken,
  setToken
} from '@/utils/auth'
import router, { resetRouter } from '@/router'
import { deleteUserCache } from '@/hooks/web/useCache'
import { createApiEncrypt } from '@/utils/encrypt'

import errorCode from './errorCode'
import { isCanceledByRequestCancellation, throwIfRequestCanceled } from './requestCancellation'

const tenantEnable = import.meta.env.VITE_APP_TENANT_ENABLE
const apiEncrypt = createApiEncrypt(import.meta.env)
const { result_code, base_url, request_timeout } = config

// 需要忽略的提示。忽略后，自动 Promise.reject('error')
const ignoreMsgs = [
  '无效的刷新令牌', // 刷新令牌被删除时，不用提示
  '刷新令牌已过期' // 使用刷新令牌，刷新获取新的访问令牌时，结果因为过期失败，此时需要忽略。否则，会导致继续 401，无法跳转到登出界面
]
export const isRelogin = { show: false } // 是否显示重新登录
/**
 * 请求选项 silent 为 true 时，业务错误、500、网络与 HTTP 错误不弹出提示，改以要提示的文字拒绝（SilentRequestError），由调用方自行提示；
 * 默认 false。401 刷新令牌与登出（isToken 为 false 的免登请求除外）、忽略的提示、901、空响应与解密失败、请求取消的处理不变（仍由这里提示或原样拒绝）
 */
const isSilent = (config?: object) => (config as Recordable | undefined)?.silent === true

/** 请求选项 silent 为 true 时、交给调用方提示的错误；message 为本应提示的文字，code 为业务错误码，网络与 HTTP 错误时为空 */
export class SilentRequestError extends Error {
  readonly code?: number

  constructor(message: string, code?: number) {
    super(message)
    this.name = 'SilentRequestError'
    this.code = code
  }
}

/** 是否为明确的附件响应 */
const isAttachment = (response: AxiosResponse) =>
  /^\s*attachment/i.test(String(response.headers['content-disposition'] ?? ''))

/** 是否为 CommonResult 失败响应：code 为非成功整数，msg 为字符串，只含 code、msg、空 data */
const isErrorResult = (result: any) =>
  Number.isInteger(result?.code) &&
  result.code !== 0 &&
  result.code !== result_code &&
  typeof result.msg === 'string' &&
  result.data == null &&
  Object.keys(result).every((key) => ['code', 'msg', 'data'].includes(key))

// Axios 无感知刷新令牌，参考 https://www.dashingdog.cn/article/11 与 https://segmentfault.com/a/1190000020210980 实现
// 请求队列
let requestList: any[] = []
let isRefreshToken = false // 是否正在刷新中
// 请求白名单，无须 token 的接口；按去掉 query 后的完整路径匹配，避免 /system/login-log 等业务接口被误判
const whiteList: string[] = ['/system/auth/login', '/system/auth/refresh-token']

// 创建axios实例
const service: AxiosInstance = axios.create({
  baseURL: base_url, // api 的 base_url
  timeout: request_timeout, // 请求超时时间
  withCredentials: false, // 禁用 Cookie 等信息
  // 自定义参数序列化函数
  paramsSerializer: (params) => qs.stringify(params, { allowDots: true })
})

// request拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 是否需要设置访问租户；该配置仅供前端请求拦截器使用，Axios 不会发送值为 false 的请求头
    const isVisitTenant = config.headers.get('isVisitTenant') !== false
    if (isVisitTenant) {
      config.headers.delete('isVisitTenant')
    } else {
      // 保留 false，刷新令牌后重新发起的请求复用同一个 config，仍不设置访问租户
      config.headers.delete('visit-tenant-id')
    }
    // 是否需要设置租户；同样保留 false，Axios 不会发送
    const isTenant = config.headers.get('isTenant') !== false
    if (isTenant) {
      config.headers.delete('isTenant')
    } else {
      config.headers.delete('tenant-id')
    }
    // 是否需要设置 token；命中白名单的接口（如 /system/auth/login）不带 token
    let isToken = (config!.headers || {}).isToken !== false
    if (isToken && whiteList.includes(config.url?.split('?')[0] ?? '')) {
      isToken = false
    }
    if (getAccessToken() && isToken) {
      config.headers.Authorization = 'Bearer ' + getAccessToken() // 让每个请求携带自定义 token
    }
    // 设置租户
    if (tenantEnable && tenantEnable === 'true') {
      const tenantId = getTenantId()
      if (tenantId && isTenant) {
        config.headers['tenant-id'] = tenantId
      }
      // 只有登录时，才设置 visit-tenant-id 访问租户
      const visitTenantId = getVisitTenantId()
      if (config.headers.Authorization && visitTenantId && isVisitTenant) {
        config.headers['visit-tenant-id'] = visitTenantId
      }
    }
    const method = config.method?.toUpperCase()
    // 防止 GET 请求缓存
    if (method === 'GET') {
      config.headers['Cache-Control'] = 'no-cache'
      config.headers['Pragma'] = 'no-cache'
      // 省略值为 null 的查询参数，避免清空日期范围后发送 createTime=，被后端绑定成空数组；数组内的 null 保留，不改变元素位置
      if (config.params) {
        config.params = Object.fromEntries(
          Object.entries(config.params).filter(([, value]) => value !== null)
        )
      }
    }
    // 自定义参数序列化函数
    else if (method === 'POST') {
      const contentType = config.headers['Content-Type'] || config.headers['content-type']
      if (contentType === 'application/x-www-form-urlencoded') {
        if (config.data && typeof config.data !== 'string') {
          config.data = qs.stringify(config.data)
        }
      }
    }
    // 是否 API 加密
    if ((config!.headers || {}).isEncrypt && !(config!.headers || {}).isEncrypted) {
      try {
        // 加密请求数据
        if (config.data) {
          config.data = apiEncrypt.encryptRequest(config.data)
          // 设置加密标识头
          config.headers[apiEncrypt.getEncryptHeader()] = 'true'
        }
      } catch (error) {
        console.error('请求数据加密失败:', error)
        throw error
      }
    }
    return config
  },
  (error: AxiosError) => {
    // Do something with request error
    console.log(error) // for debug
    return Promise.reject(error)
  }
)

// response 拦截器
service.interceptors.response.use(
  async (response: AxiosResponse<any>) => {
    let { data } = response
    const config = response.config
    const { t } = useI18n()
    // 本处理函数主动抛出的错误不会进入下方的错误拦截器：与其一样提示后再抛出，被取消的请求不提示
    const withMessage = (error: Error) => {
      // 取消优先：等待（如解析错误 blob）期间请求已被取消时不提示，不当作普通错误。
      // request 封装登记的取消改抛取消错误（沿用 throwIfRequestCanceled）；
      // 调用方自管的 signal / cancelToken 已取消时原样抛出、不提示
      throwIfRequestCanceled(config)
      if (config.signal?.aborted || config.cancelToken?.reason) {
        return error
      }
      if (!axios.isCancel(error)) {
        ElMessage.error(error.message || t('sys.api.errorMessage'))
      }
      return error
    }
    throwIfRequestCanceled(config)
    if (!data) {
      // 返回“[HTTP]请求没有返回值”;
      throw withMessage(new Error())
    }

    // 检查是否需要解密响应数据
    const encryptHeader = apiEncrypt.getEncryptHeader()
    const isEncryptResponse =
      response.headers[encryptHeader] === 'true' ||
      response.headers[encryptHeader.toLowerCase()] === 'true'
    if (isEncryptResponse && typeof data === 'string') {
      try {
        // 解密响应数据
        data = apiEncrypt.decryptResponse(data)
      } catch (error) {
        console.error('响应数据解密失败:', error)
        throw withMessage(new Error('响应数据解密失败: ' + (error as Error).message))
      }
    }

    // 未设置状态码则默认成功状态
    // 二进制数据则直接返回，例如说 Excel 导出。按请求配置的 responseType 判断，
    // 不依赖 XHR 对象；配置未设置时回退读取 XHR 的 responseType
    const responseType = config.responseType || response.request?.responseType
    if (responseType === 'blob' || responseType === 'arraybuffer') {
      // 注意：如果导出的响应为 json，说明可能失败了，不直接返回进行下载。
      // 认证、鉴权过滤器写出的类型带 charset（application/json;charset=UTF-8），按包含判断
      const dataType = String(response.data?.type ?? '').toLowerCase()
      if (!dataType.includes('application/json') || isAttachment(response)) {
        return response.data
      }
      const result = await new Response(response.data).json().catch(() => undefined)
      throwIfRequestCanceled(config)
      if (!isErrorResult(result)) {
        return response.data
      }
      data = result
    }
    const code = data.code ?? result_code
    // 获取错误信息
    const msg = data.msg || errorCode[code] || errorCode['default']
    if (ignoreMsgs.indexOf(msg) !== -1) {
      // 如果是忽略的错误码，直接返回 msg 异常
      return Promise.reject(msg)
    } else if (code === 401 && (config.headers || {}).isToken === false) {
      // 免登请求未携带令牌，不刷新令牌，也不提示重新登录
      if (isSilent(config)) {
        return Promise.reject(new SilentRequestError(msg, code))
      }
      ElNotification.error({ title: msg })
      return Promise.reject('error')
    } else if (code === 401) {
      // 如果未认证，并且未进行刷新令牌，说明可能是访问令牌过期了
      if (!isRefreshToken) {
        // 1. 如果获取不到刷新令牌，则只能执行登出操作。不进入刷新状态，否则之后的 401 请求会一直排队等待
        if (!getRefreshToken()) {
          return handleAuthorized()
        }
        isRefreshToken = true
        // 2. 进行刷新访问令牌
        try {
          const refreshTokenRes = await refreshToken()
          // 2.1 刷新成功，则回放队列的请求 + 当前请求
          setToken((await refreshTokenRes).data.data)
          config.headers!.Authorization = 'Bearer ' + getAccessToken()
          requestList.forEach((cb: any) => {
            cb()
          })
          requestList = []
          if ((config!.headers || {}).isEncrypt) {
            ;(config!.headers || {}).isEncrypted = true
          }
          return service(config)
        } catch (e) {
          // 为什么需要 catch 异常呢？刷新失败时，请求因为 Promise.reject 触发异常。
          // 2.2 刷新失败，只回放队列的请求
          requestList.forEach((cb: any) => {
            cb()
          })
          // 提示是否要登出。即不回放当前请求！不然会形成递归
          return handleAuthorized()
        } finally {
          requestList = []
          isRefreshToken = false
        }
      } else {
        // 添加到队列，等待刷新获取到新的令牌
        return new Promise((resolve) => {
          requestList.push(() => {
            config.headers!.Authorization = 'Bearer ' + getAccessToken() // 让每个请求携带自定义token 请根据实际情况自行修改
            // 回放时请求体已是首次发送的密文，标记已加密，避免请求拦截器二次加密
            if ((config!.headers || {}).isEncrypt) {
              ;(config!.headers || {}).isEncrypted = true
            }
            resolve(service(config))
          })
        })
      }
    } else if (code === 500) {
      if (isSilent(config)) {
        return Promise.reject(new SilentRequestError(t('sys.api.errMsg500'), code))
      }
      ElMessage.error(t('sys.api.errMsg500'))
      return Promise.reject(new Error(msg))
    } else if (code === 901) {
      ElMessage.error({
        offset: 300,
        dangerouslyUseHTMLString: true,
        message:
          '<div>' +
          t('sys.api.errMsg901') +
          '</div>' +
          '<div> &nbsp; </div>' +
          '<div>参考 https://doc.iocoder.cn/ 教程</div>' +
          '<div> &nbsp; </div>' +
          '<div>5 分钟搭建本地环境</div>'
      })
      return Promise.reject(new Error(msg))
    } else if (code !== 0 && code !== 200) {
      if (msg === '无效的刷新令牌') {
        // hard coding：忽略这个提示，直接登出
        console.log(msg)
        return handleAuthorized()
      } else if (isSilent(config)) {
        return Promise.reject(new SilentRequestError(msg, code))
      } else {
        ElNotification.error({ title: msg })
      }
      return Promise.reject('error')
    } else {
      return data
    }
  },
  (error: AxiosError) => {
    // request.cancelRequest / cancelAllRequest 主动取消的请求（含刷新令牌后的回放）不提示，原样拒绝；调用方自管 signal 的取消仍按原逻辑提示
    // 请求选项 silentCancel 为 true 时，调用方自管 signal 的取消同样不提示（默认 false）
    if (
      isCanceledByRequestCancellation(error) ||
      (axios.isCancel(error) && (error.config as Recordable | undefined)?.silentCancel === true)
    ) {
      return Promise.reject(error)
    }
    console.log('err' + error) // for debug
    let { message } = error
    const { t } = useI18n()
    if (message === 'Network Error') {
      message = t('sys.api.errorMessage')
    } else if (message.includes('timeout')) {
      message = t('sys.api.apiTimeoutMessage')
    } else if (message.includes('Request failed with status code')) {
      message = t('sys.api.apiRequestFailed') + message.substr(message.length - 3)
    }
    if (isSilent(error.config)) {
      // 取消仍原样拒绝，调用方可按 axios.isCancel 识别
      return Promise.reject(axios.isCancel(error) ? error : new SilentRequestError(message))
    }
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

const refreshToken = async () => {
  // tenant-id 只随本次刷新请求发送，不写入 axios.defaults：避免遗留到之后的裸 axios 请求和新建的 axios 实例
  // （如 createRequest 创建的通用实例会按 Axios 标准继承全局 defaults）
  return await axios.post(
    base_url + '/system/auth/refresh-token?refreshToken=' + getRefreshToken(),
    undefined,
    { headers: { 'tenant-id': getTenantId() } }
  )
}
// 登录类页面（账号登录、第三方登录回调）：未认证时不弹出重新登录提示
const loginPagePaths = ['/login', '/social-login']

/** 未认证时提示重新登录 */
const handleAuthorized = () => {
  const { t } = useI18n()
  // 按当前路由判断是否在登录页，不按地址包含 login 判断，避免 /system/login-log 等业务页被误判而不提示
  if (!isRelogin.show && !loginPagePaths.includes(router.currentRoute.value.path)) {
    isRelogin.show = true
    ElMessageBox.confirm(t('sys.api.timeoutMessage'), t('common.confirmTitle'), {
      showCancelButton: false,
      closeOnClickModal: false,
      showClose: false,
      closeOnPressEscape: false,
      confirmButtonText: t('login.relogin'),
      type: 'warning'
    }).then(() => {
      resetRouter() // 重置静态路由表
      deleteUserCache() // 删除用户缓存
      removeToken()
      isRelogin.show = false
      // 干掉token后再走一次路由让它过router.beforeEach的校验
      window.location.href = window.location.href
    })
  }
  return Promise.reject(t('sys.api.timeoutMessage'))
}
export { service }
