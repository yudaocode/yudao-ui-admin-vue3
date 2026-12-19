<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import { ElLoading } from 'element-plus'

import { getQueryParam, kebabToCamelCase } from '@/utils'
import { clearSocialCallback, getSocialCallback } from '@/utils/social'
// 仅本页使用 animate.css 的进场动画，局部引入，不再全局加载
import 'animate.css'

import { useDesign } from '@/hooks/web/useDesign'
import { useAppStore } from '@/store/modules/app'
import { useIcon } from '@/hooks/web/useIcon'
import { login, socialLogin } from '@/api/login'
import * as authUtil from '@/utils/auth'
import { ThemeSwitch } from '@/layout/components/theme-switch'
import { LocaleDropdown } from '@/layout/components/locale-dropdown'
import { Verify } from '@/components/captcha'
import router from '@/router'
import { useValidator } from '@/hooks/web/useValidator'

import { LoginStateEnum, resolveLoginRedirect, useLoginState, useLoginTenant } from './use-login'
import { LoginFormTitle } from './components'

defineOptions({ name: 'SocialLogin' })

const { t } = useI18n()
const { required } = useValidator()

const appStore = useAppStore()
const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('login')
const { tenantEnable, tenantList, loadTenantList, validateTenant } = useLoginTenant()
const iconAvatar = useIcon({ icon: 'ep:avatar' })
const iconLock = useIcon({ icon: 'ep:lock' })
const formLogin = ref<FormInstance>()
const { getLoginState } = useLoginState()
const { push } = useRouter()
const loginLoading = ref(false)
const verify = ref<InstanceType<typeof Verify>>()
const captchaType = ref('blockPuzzle') // blockPuzzle 滑块 clickWord 点击文字 pictureWord 文字验证码

const getShow = computed(() => unref(getLoginState) === LoginStateEnum.LOGIN)

const LoginRules = {
  tenantId: [required()],
  username: [required()],
  password: [required()]
}
const loginData = reactive({
  isShowPassword: false,
  captchaEnable: import.meta.env.VITE_APP_CAPTCHA_ENABLE !== 'false',
  loginForm: {
    tenantId: undefined as number | undefined,
    username: 'admin',
    password: 'admin123',
    captchaVerification: '',
    rememberMe: false
  }
})

// 登录进行中的同步锁：Enter 与点击、验证码 success 重复回调只触发一次登录；
// 不复用 loginLoading，避免其它流程未复位 loginLoading 时阻塞账号登录
let loginPending = false
/** 获取验证码 */
async function getCode() {
  if (loginPending) {
    return
  }
  // 情况一，未开启：则直接登录
  if (!loginData.captchaEnable) {
    await handleLogin({})
  } else {
    // 情况二，已开启：则展示验证码；只有完成验证码的情况，才进行登录
    // 弹出验证码
    verify.value?.show()
  }
}

/** 记住我，并选中默认租户 */
async function getCookie() {
  const loginForm = authUtil.getLoginForm()
  if (loginForm) {
    loginData.loginForm = {
      ...loginData.loginForm,
      username: loginForm.username ? loginForm.username : loginData.loginForm.username,
      rememberMe: loginForm.rememberMe ? true : false
    }
  }
  // 优先选中发起第三方授权时的租户
  loginData.loginForm.tenantId = await loadTenantList(loginForm?.tenantName, authUtil.getTenantId())
}

watch(
  () => loginData.loginForm.rememberMe,
  (rememberMe) => {
    if (!rememberMe) {
      authUtil.removeLoginForm()
    }
  }
)
const loading = ref() // ElLoading.service 返回的实例

// 第三方登录回调的参数：读取后清理地址栏，避免 code 泄露或重复使用
// type、redirect 由 modules/login-form.vue 整体 encode 过一次，getQueryParam 会先 decode 再取值
const socialType = getQueryParam('type')
const socialRedirect = getQueryParam('redirect')
const { code: socialCode, state: socialState } = getSocialCallback()
clearSocialCallback(router.options.history)

/** 尝试登录: 当账号已经绑定，socialLogin会直接获得token */
async function tryLogin() {
  try {
    const res = await socialLogin(socialType, socialCode, socialState)
    authUtil.setToken(res)

    // redirect 可能带 query、hash，所以使用字符串跳转；只接受站内绝对路径
    router.push(resolveLoginRedirect(socialRedirect))
  } catch (err) {}
}

/** 登录 */
async function handleLogin(params) {
  if (loginPending) {
    return
  }
  loginPending = true
  loginLoading.value = true
  try {
    const tenantValid = await validateTenant(formLogin.value, loginData.loginForm.tenantId)
    if (!tenantValid) {
      return
    }
    // 校验表单
    const valid = await formLogin.value?.validate(() => undefined)
    if (!valid) {
      return
    }

    let redirect = socialRedirect

    const loginDataLoginForm = { ...loginData.loginForm }
    const res = await login({
      // 账号密码登录
      username: loginDataLoginForm.username,
      password: loginDataLoginForm.password,
      captchaVerification: params.captchaVerification,
      // 社交登录
      socialCode,
      socialState,
      socialType
    })
    if (!res) {
      return
    }
    loading.value = ElLoading.service({
      lock: true,
      text: '正在加载系统中...',
      background: 'rgba(0, 0, 0, 0.7)'
    })
    if (loginDataLoginForm.rememberMe) {
      authUtil.setLoginForm({
        ...loginDataLoginForm,
        tenantName:
          tenantList.value.find((item) => item.id === loginDataLoginForm.tenantId)?.name ?? ''
      })
    } else {
      authUtil.removeLoginForm()
    }
    authUtil.setToken(res)
    if (!redirect) {
      redirect = '/'
    }
    // 判断是否为SSO登录
    if (redirect.indexOf('sso') !== -1) {
      window.location.href = window.location.href.replace('/login?redirect=', '')
    } else {
      // 与账号登录一致：整串交给路由解析，原样保留 query、hash；只接受站内绝对路径
      push(resolveLoginRedirect(redirect))
    }
  } finally {
    loginPending = false
    loginLoading.value = false
    // 校验失败、接口无返回或异常时，尚未创建 loading 实例
    loading.value?.close()
    loading.value = undefined
  }
}

/** 初始化 */
onMounted(() => {
  // 缺少回调参数（例如说，清理地址栏后刷新、直接访问），无法社交登录，退回登录页，并保留 redirect
  if (!socialType || !socialCode || !socialState) {
    router.replace({ path: '/login', query: socialRedirect ? { redirect: socialRedirect } : {} })
    return
  }
  getCookie()
  tryLogin()
})
</script>

<template>
  <div
    :class="prefixCls"
    class="relative h-[100%] lt-md:px-10px lt-sm:px-10px lt-xl:px-10px lt-xl:px-10px"
  >
    <div class="relative mx-auto h-full flex">
      <div
        :class="`${prefixCls}__left flex-1 bg-gray-500 bg-opacity-20 relative p-30px lt-xl:hidden overflow-x-hidden overflow-y-auto`"
      >
        <!-- 左上角的 logo + 系统标题 -->
        <div class="relative flex items-center text-white">
          <img alt="" class="mr-10px h-48px w-48px" src="@/assets/common/logo.png" />
          <span class="text-20px font-bold">{{ kebabToCamelCase(appStore.getTitle) }}</span>
        </div>
        <!-- 左边的背景图 + 欢迎语 -->
        <div class="h-[calc(100%-60px)] flex items-center justify-center">
          <TransitionGroup
            appear
            enter-active-class="animate__animated animate__bounceInLeft"
            tag="div"
          >
            <img key="1" alt="" class="w-350px" src="@/assets/login/login-box-bg.svg" />
            <div key="2" class="text-3xl text-white">{{ t('login.welcome') }}</div>
            <div key="3" class="mt-5 text-14px font-normal text-white">
              {{ t('login.message') }}
            </div>
          </TransitionGroup>
        </div>
      </div>
      <div
        class="relative flex-1 p-30px dark:bg-[var(--login-bg-color)] lt-sm:p-10px overflow-x-hidden overflow-y-auto"
      >
        <!-- 右上角的主题、语言选择 -->
        <div
          class="flex items-center justify-between text-white at-2xl:justify-end at-xl:justify-end"
        >
          <div class="flex items-center at-2xl:hidden at-xl:hidden">
            <img alt="" class="mr-10px h-48px w-48px" src="@/assets/common/logo.png" />
            <span class="text-20px font-bold">{{ kebabToCamelCase(appStore.getTitle) }}</span>
          </div>
          <div class="flex items-center justify-end space-x-10px h-48px">
            <ThemeSwitch
              :model-value="appStore.getIsDark"
              @update:model-value="appStore.setIsDark($event)"
            />
            <LocaleDropdown class="dark:text-white lt-xl:text-white" />
          </div>
        </div>
        <!-- 右边的登录界面 -->
        <Transition appear enter-active-class="animate__animated animate__bounceInRight">
          <div
            class="m-auto h-[calc(100%-60px)] w-[100%] flex items-center at-2xl:max-w-500px at-lg:max-w-500px at-md:max-w-500px at-xl:max-w-500px"
          >
            <!-- 账号登录 -->
            <el-form
              v-show="getShow"
              ref="formLogin"
              :model="loginData.loginForm"
              :rules="LoginRules"
              class="login-form"
              label-position="top"
              label-width="120px"
              size="large"
            >
              <el-row style="margin-right: -10px; margin-left: -10px">
                <el-col :span="24" style="padding-right: 10px; padding-left: 10px">
                  <el-form-item>
                    <LoginFormTitle style="width: 100%" />
                  </el-form-item>
                </el-col>
                <el-col :span="24" style="padding-right: 10px; padding-left: 10px">
                  <el-form-item v-if="tenantEnable" prop="tenantId">
                    <el-select
                      v-model="loginData.loginForm.tenantId"
                      :placeholder="t('login.tenantNamePlaceholder')"
                      class="w-full"
                      filterable
                    >
                      <template #prefix>
                        <Icon icon="ep:house" />
                      </template>
                      <el-option
                        v-for="item in tenantList"
                        :key="item.id"
                        :label="item.name"
                        :value="item.id"
                      />
                    </el-select>
                  </el-form-item>
                </el-col>
                <el-col :span="24" style="padding-right: 10px; padding-left: 10px">
                  <el-form-item prop="username">
                    <el-input
                      v-model="loginData.loginForm.username"
                      :placeholder="t('login.usernamePlaceholder')"
                      :prefix-icon="iconAvatar"
                    />
                  </el-form-item>
                </el-col>
                <el-col :span="24" style="padding-right: 10px; padding-left: 10px">
                  <el-form-item prop="password">
                    <el-input
                      v-model="loginData.loginForm.password"
                      :placeholder="t('login.passwordPlaceholder')"
                      :prefix-icon="iconLock"
                      show-password
                      type="password"
                      @keyup.enter.stop="getCode()"
                    />
                  </el-form-item>
                </el-col>
                <el-col
                  :span="24"
                  style="
                    padding-right: 10px;
                    padding-left: 10px;
                    margin-top: -20px;
                    margin-bottom: -20px;
                  "
                >
                  <el-form-item>
                    <el-row justify="space-between" style="width: 100%">
                      <el-col :span="6">
                        <el-checkbox v-model="loginData.loginForm.rememberMe">
                          {{ t('login.remember') }}
                        </el-checkbox>
                      </el-col>
                      <el-col :offset="6" :span="12">
                        <el-link style="float: right" type="primary">
                          {{ t('login.forgetPassword') }}
                        </el-link>
                      </el-col>
                    </el-row>
                  </el-form-item>
                </el-col>
                <el-col :span="24" style="padding-right: 10px; padding-left: 10px">
                  <el-form-item>
                    <el-button
                      :loading="loginLoading"
                      class="w-[100%]"
                      type="primary"
                      @click="getCode()"
                    >
                      {{ t('login.login') }}
                    </el-button>
                  </el-form-item>
                </el-col>
                <Verify
                  v-if="loginData.captchaEnable"
                  ref="verify"
                  :captchaType="captchaType"
                  :imgSize="{ width: '400px', height: '200px' }"
                  mode="pop"
                  @success="handleLogin"
                />
              </el-row>
            </el-form>
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-login;

.#{$prefix-cls} {
  overflow: auto;

  &__left {
    &::before {
      position: absolute;
      top: 0;
      left: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      background-image: url('@/assets/login/login-bg.svg');
      background-position: center;
      background-repeat: no-repeat;
      content: '';
    }
  }
}
</style>
