import type { TenantRespVO } from '@/api/system/tenant'
import type { AuthLoginReqVO, AuthLoginRespVO, AuthRegisterReqVO } from './types'
import request from '@/config/axios'

/** 登录用户的菜单信息 Response VO */
export interface AuthMenuRespVO {
  id: number // 菜单编号
  parentId: number // 父菜单 ID
  name: string // 菜单名称
  path?: string // 路由地址，仅菜单类型为菜单或者目录时返回
  component?: string // 组件路径，仅菜单类型为菜单时返回
  componentName?: string // 组件名
  icon?: string // 菜单图标，仅菜单类型为菜单或者目录时返回
  visible: boolean // 是否可见
  keepAlive: boolean // 是否缓存
  alwaysShow?: boolean // 是否总是显示
  children?: AuthMenuRespVO[] // 子菜单
}

/** 登录用户的权限信息 Response VO，额外包括用户信息和角色列表 */
export interface AuthPermissionInfoRespVO {
  user: {
    id: number // 用户编号
    nickname: string // 用户昵称
    avatar: string // 用户头像
    deptId: number // 部门编号
    username: string // 用户账号
    email?: string // 用户邮箱
  } // 用户信息
  roles: string[] // 角色标识数组
  permissions: string[] // 操作权限数组
  menus: AuthMenuRespVO[] // 菜单树
}

/** 创建登录二维码 Response VO */
export interface AuthQrcodeCreateRespVO {
  qrcodeId: string
  secret: string
  qrContent: string
  expiresIn: number
}

export interface AuthQrcodePollRespVO {
  status: number // 扫码状态，参见 AuthQrcodeStatusEnum 枚举
  login?: AuthLoginRespVO
}

export interface AuthSmsSendReqVO {
  mobile: string
  scene: number
}

export interface AuthSmsLoginReqVO {
  mobile: string
  code: string
}

/** 登录 */
export const login = (data: AuthLoginReqVO) => {
  return request.post<AuthLoginRespVO>({
    url: '/system/auth/login',
    data,
    headers: {
      isEncrypt: false
    }
  })
}

/** 沿用登录页已选择的租户，不携带旧登录态 */
export const createQrcode = () => {
  return request.post<AuthQrcodeCreateRespVO>({
    url: '/system/auth/create-qrcode',
    headers: { isToken: false }
  })
}

/** 查询扫码登录状态 */
export const pollQrcode = (data: { qrcodeId: string; secret: string }) => {
  return request.post<AuthQrcodePollRespVO>({
    url: '/system/auth/qrcode-login',
    data,
    headers: { isToken: false }
  })
}

/** 注册 */
export const register = (data: AuthRegisterReqVO) => {
  return request.post<AuthLoginRespVO>({ url: '/system/auth/register', data })
}

/** 使用租户名，获得租户编号 */
export const getTenantIdByName = (name: string) => {
  return request.get<number | null>({ url: '/system/tenant/get-id-by-name?name=' + name })
}

/** 使用租户域名，获得租户信息 */
export const getTenantByWebsite = (website: string) => {
  return request.get<TenantRespVO | null>({
    url: '/system/tenant/get-by-website?website=' + website
  })
}

/** 登出 */
export const logout = () => {
  return request.post<boolean>({ url: '/system/auth/logout' })
}

/** 获取用户权限信息 */
export const getAuthPermissionInfo = () => {
  return request.get<AuthPermissionInfoRespVO | null>({
    url: '/system/auth/get-permission-info',
    headers: {
      isVisitTenant: false
    }
  })
}

/** 获取登录验证码 */
export const sendSmsCode = (data: AuthSmsSendReqVO) => {
  return request.post<boolean>({ url: '/system/auth/send-sms-code', data })
}

/** 短信验证码登录 */
export const smsLogin = (data: AuthSmsLoginReqVO) => {
  return request.post<AuthLoginRespVO>({ url: '/system/auth/sms-login', data })
}

/** 社交快捷登录，使用 code 授权码 */
export function socialLogin(type: string, code: string, state: string) {
  return request.post<AuthLoginRespVO>({
    url: '/system/auth/social-login',
    data: {
      type,
      code,
      state
    }
  })
}

/** 社交授权的跳转 */
export const socialAuthRedirect = (type: number, redirectUri: string) => {
  return request.get<string>({
    url: '/system/auth/social-auth-redirect?type=' + type + '&redirectUri=' + redirectUri
  })
}

/** 获取验证图片以及 token */
export const getCode = (data: any) => {
  return request.postOriginal({ url: 'system/captcha/get', data })
}

/** 滑动或者点选验证 */
export const reqCheck = (data: any) => {
  return request.postOriginal({ url: 'system/captcha/check', data })
}

/** 通过短信重置密码 */
export const smsResetPassword = (data: any) => {
  return request.post<boolean>({ url: '/system/auth/reset-password', data })
}
