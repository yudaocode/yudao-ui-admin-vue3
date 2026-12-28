import type { FormInstance } from 'element-plus'
import type { TenantRespVO } from '@/api/system/tenant'

import { getTenantByWebsite } from '@/api/login'
import { getSimpleTenantList } from '@/api/system/tenant'
import { getTenantId, setTenantId } from '@/utils/auth'

/** 登录表单状态枚举 */
export enum LoginStateEnum {
  LOGIN, // 账号登录
  REGISTER, // 注册
  RESET_PASSWORD, // 重置密码
  MOBILE, // 手机登录
  QR_CODE, // 二维码登录
  SSO // SSO 授权登录
}

const currentState = ref(LoginStateEnum.LOGIN)

/** 登录表单的当前状态 */
export function useLoginState() {
  function setLoginState(state: LoginStateEnum) {
    currentState.value = state
  }
  const getLoginState = computed(() => currentState.value)

  function handleBackLogin() {
    setLoginState(LoginStateEnum.LOGIN)
  }

  return {
    setLoginState,
    getLoginState,
    handleBackLogin
  }
}

let tenantPromise: Promise<[TenantRespVO[], TenantRespVO | null]> | undefined // 同时挂载的表单共用一次请求

/** 登录页的租户下拉：只列出启用的租户，表单提交前把选中的租户保存为请求租户 */
export function useLoginTenant() {
  const tenantEnable = import.meta.env.VITE_APP_TENANT_ENABLE === 'true'
  const tenantList = ref<TenantRespVO[]>([])

  /** 加载租户列表，返回默认选中的启用租户编号：指定的租户编号 > 域名绑定 > 上次登录 > 指定的租户名 */
  async function loadTenantList(tenantName?: string, preferredTenantId?: number) {
    if (!tenantEnable) {
      return undefined
    }
    tenantPromise ??= Promise.all([
      getSimpleTenantList(),
      getTenantByWebsite(location.host)
    ]).finally(() => {
      tenantPromise = undefined
    })
    const [list, websiteTenant] = await tenantPromise
    tenantList.value = list
    const defaultTenantName = tenantName || import.meta.env.VITE_APP_DEFAULT_LOGIN_TENANT
    return [
      preferredTenantId,
      websiteTenant?.id,
      getTenantId(),
      list.find((item) => item.name === defaultTenantName)?.id
    ].find((id) => list.some((item) => item.id === id))
  }

  /** 校验表单的租户字段，通过后保存为后续请求的租户 */
  async function validateTenant(form: FormInstance | undefined, tenantId?: number) {
    if (!tenantEnable) {
      return true
    }
    const valid = await form?.validateField('tenantId', () => undefined)
    if (!valid) {
      return false
    }
    setTenantId(tenantId!)
    return true
  }

  return {
    tenantEnable,
    tenantList,
    loadTenantList,
    validateTenant
  }
}

/**
 * 登录、注册、第三方登录成功后的跳转目标：只接受站内绝对路径（以 / 开头且不是 // 协议相对地址），
 * 其它值（空、非字符串如路由 query 的数组、相对路径、外部地址）回到首页。返回字符串，由 router.push 按原样解析 query、hash
 */
export function resolveLoginRedirect(redirect: unknown): string {
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/'
}
