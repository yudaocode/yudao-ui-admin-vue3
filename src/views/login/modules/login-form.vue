<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { RouteLocationNormalizedLoaded } from 'vue-router'

import { ElLoading } from 'element-plus'

import { Verify } from '@/components/captcha'
import { useIcon } from '@/hooks/web/useIcon'
import * as authUtil from '@/utils/auth'
import { buildSocialRedirectUri } from '@/utils/social'
import { login, socialAuthRedirect } from '@/api/login'
import { useValidator } from '@/hooks/web/useValidator'

import { LoginFormTitle } from '../components'
import { LoginStateEnum, resolveLoginRedirect, useLoginState, useLoginTenant } from '../use-login'

defineOptions({ name: 'LoginForm' })

const { t } = useI18n()
const { required } = useValidator()
const message = useMessage()
const { tenantEnable, tenantList, loadTenantList, validateTenant } = useLoginTenant()
const iconAvatar = useIcon({ icon: 'ep:avatar' })
const iconLock = useIcon({ icon: 'ep:lock' })
const formLogin = ref<FormInstance>()
const { setLoginState, getLoginState } = useLoginState()
const { currentRoute, push, resolve } = useRouter()
const redirect = ref<string>('')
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
  captchaEnable: import.meta.env.VITE_APP_CAPTCHA_ENABLE,
  loginForm: {
    tenantId: undefined as number | undefined,
    username: import.meta.env.VITE_APP_DEFAULT_LOGIN_USERNAME || '',
    password: import.meta.env.VITE_APP_DEFAULT_LOGIN_PASSWORD || '',
    captchaVerification: '',
    rememberMe: true // 默认记录我。如果不需要，可手动修改
  }
})

const socialList = [
  { icon: 'ant-design:wechat-filled', type: 30 },
  { icon: 'ant-design:dingtalk-circle-filled', type: 20 },
  { icon: 'ant-design:github-filled', type: 0 },
  { icon: 'ant-design:alipay-circle-filled', type: 0 }
]

// 登录进行中的同步锁：Enter 与点击、验证码 success 重复回调只触发一次登录；
// 不复用 loginLoading，避免社交登录失败未复位 loginLoading 时阻塞账号登录
let loginPending = false
/** 获取验证码 */
async function getCode() {
  if (loginPending) {
    return
  }
  // 情况一，未开启：则直接登录
  if (loginData.captchaEnable === 'false') {
    await handleLogin({})
  } else {
    // 情况二，已开启：则展示验证码；只有完成验证码的情况，才进行登录
    // 弹出验证码
    verify.value?.show()
  }
}

/** 扫码登录与账号登录一样，先确定租户 */
async function handleQrcodeLogin() {
  const tenantValid = await validateTenant(formLogin.value, loginData.loginForm.tenantId)
  if (!tenantValid) {
    return
  }
  setLoginState(LoginStateEnum.QR_CODE)
}

/** 记住我，并选中默认租户 */
async function getLoginFormCache() {
  const loginForm = authUtil.getLoginForm()
  if (loginForm) {
    loginData.loginForm = {
      ...loginData.loginForm,
      username: loginForm.username ? loginForm.username : loginData.loginForm.username,
      rememberMe: loginForm.rememberMe
    }
  }
  loginData.loginForm.tenantId = await loadTenantList(loginForm?.tenantName)
}

const loading = ref() // ElLoading.service 返回的实例
/** 登录 */
async function handleLogin(params: any) {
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
    const loginDataLoginForm = { ...loginData.loginForm }
    loginDataLoginForm.captchaVerification = params.captchaVerification
    const res = await login(loginDataLoginForm)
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
    if (!redirect.value) {
      redirect.value = '/'
    }
    // 判断是否为SSO登录
    if (redirect.value.indexOf('sso') !== -1) {
      window.location.href = window.location.href.replace('/login?redirect=', '')
    } else {
      // 整串交给路由解析，原样保留 query、hash（{ path } 形式会丢弃 query 并重复编码 hash）；只接受站内绝对路径
      await push(resolveLoginRedirect(redirect.value))
    }
  } finally {
    loginPending = false
    loginLoading.value = false
    // 校验失败、接口无返回或异常时，尚未创建 loading 实例
    loading.value?.close()
    loading.value = undefined
  }
}

/** 社交登录 */
async function doSocialLogin(type: number) {
  if (type === 0) {
    message.error('此方式未配置')
  } else {
    // 回调页沿用此处选中的租户
    const tenantValid = await validateTenant(formLogin.value, loginData.loginForm.tenantId)
    if (!tenantValid) {
      return
    }
    loginLoading.value = true
    // 计算 redirectUri
    // 注意: type、redirect 需要先 encode 一次，否则钉钉回调会丢失。
    // 回调页 social-login.vue 用 getQueryParam() 先 decode 再取值
    const redirectUri = buildSocialRedirectUri(resolve('/social-login').href, {
      type,
      redirect: redirect.value || '/'
    })

    // 进行跳转
    window.location.href = await socialAuthRedirect(type, encodeURIComponent(redirectUri))
  }
}

watch(
  () => loginData.loginForm.rememberMe,
  (rememberMe) => {
    if (!rememberMe) {
      authUtil.removeLoginForm()
    }
  }
)
watch(
  () => currentRoute.value,
  (route: RouteLocationNormalizedLoaded) => {
    redirect.value = route?.query?.redirect as string
  },
  {
    immediate: true
  }
)

/** 初始化 */
onMounted(() => {
  getLoginFormCache()
})
</script>

<template>
  <ElForm
    v-show="getShow"
    ref="formLogin"
    :model="loginData.loginForm"
    :rules="LoginRules"
    class="login-form"
    label-position="top"
    label-width="120px"
    size="large"
  >
    <ElRow class="mx-[-10px]">
      <ElCol :span="24" class="px-10px">
        <ElFormItem>
          <LoginFormTitle class="w-full" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="24" class="px-10px">
        <ElFormItem v-if="tenantEnable" prop="tenantId">
          <ElSelect
            v-model="loginData.loginForm.tenantId"
            :placeholder="t('login.tenantNamePlaceholder')"
            class="w-full"
            filterable
          >
            <template #prefix>
              <Icon icon="ep:house" />
            </template>
            <ElOption
              v-for="item in tenantList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="24" class="px-10px">
        <ElFormItem prop="username">
          <ElInput
            v-model="loginData.loginForm.username"
            :placeholder="t('login.usernamePlaceholder')"
            autocomplete="username"
            :prefix-icon="iconAvatar"
          />
        </ElFormItem>
      </ElCol>
      <ElCol :span="24" class="px-10px">
        <ElFormItem prop="password">
          <ElInput
            v-model="loginData.loginForm.password"
            :placeholder="t('login.passwordPlaceholder')"
            autocomplete="current-password"
            :prefix-icon="iconLock"
            show-password
            type="password"
            @keyup.enter.stop="getCode()"
          />
        </ElFormItem>
      </ElCol>
      <ElCol :span="24" class="px-10px mt-[-20px] mb-[-20px]">
        <ElFormItem>
          <ElRow justify="space-between" style="width: 100%">
            <ElCol :span="6">
              <ElCheckbox v-model="loginData.loginForm.rememberMe">
                {{ t('login.remember') }}
              </ElCheckbox>
            </ElCol>
            <ElCol :offset="6" :span="12">
              <ElLink
                class="float-right"
                type="primary"
                @click="setLoginState(LoginStateEnum.RESET_PASSWORD)"
              >
                {{ t('login.forgetPassword') }}
              </ElLink>
            </ElCol>
          </ElRow>
        </ElFormItem>
      </ElCol>
      <ElCol :span="24" class="px-10px">
        <ElFormItem>
          <ElButton :loading="loginLoading" class="w-full" type="primary" @click="getCode()">
            {{ t('login.login') }}
          </ElButton>
        </ElFormItem>
      </ElCol>
      <Verify
        v-if="loginData.captchaEnable === 'true'"
        ref="verify"
        :captchaType="captchaType"
        :imgSize="{ width: '400px', height: '200px' }"
        mode="pop"
        @success="handleLogin"
      />
      <ElCol :span="24" class="px-10px">
        <ElFormItem>
          <ElRow :gutter="5" justify="space-between" style="width: 100%">
            <ElCol :span="8">
              <ElButton class="w-full" @click="setLoginState(LoginStateEnum.MOBILE)">
                {{ t('login.btnMobile') }}
              </ElButton>
            </ElCol>
            <ElCol :span="8">
              <ElButton class="w-full" @click="handleQrcodeLogin">
                {{ t('login.btnQRCode') }}
              </ElButton>
            </ElCol>
            <ElCol :span="8">
              <ElButton class="w-full" @click="setLoginState(LoginStateEnum.REGISTER)">
                {{ t('login.btnRegister') }}
              </ElButton>
            </ElCol>
          </ElRow>
        </ElFormItem>
      </ElCol>
      <ElDivider content-position="center">{{ t('login.otherLogin') }}</ElDivider>
      <ElCol :span="24" class="px-10px">
        <ElFormItem>
          <div class="w-full flex justify-between">
            <Icon
              v-for="(item, key) in socialList"
              :key="key"
              :icon="item.icon"
              :size="30"
              class="anticon cursor-pointer"
              color="#999"
              @click="doSocialLogin(item.type)"
            />
          </div>
        </ElFormItem>
      </ElCol>
      <ElDivider content-position="center">萌新必读</ElDivider>
      <ElCol :span="24" class="px-10px">
        <ElFormItem>
          <div class="w-full flex justify-between">
            <ElLink href="https://doc.iocoder.cn/" target="_blank">📚开发指南</ElLink>
            <ElLink href="https://doc.iocoder.cn/video/" target="_blank">🔥视频教程</ElLink>
            <ElLink href="https://www.iocoder.cn/Interview/good-collection/" target="_blank">
              ⚡面试手册
            </ElLink>
            <ElLink href="http://static.yudao.iocoder.cn/mp/Aix9975.jpeg" target="_blank">
              🤝外包咨询
            </ElLink>
          </div>
        </ElFormItem>
      </ElCol>
    </ElRow>
  </ElForm>
</template>

<style lang="scss" scoped>
:deep(.anticon) {
  &:hover {
    color: var(--el-color-primary) !important;
  }
}

.login-code {
  float: right;
  width: 100%;
  height: 38px;

  img {
    width: 100%;
    height: auto;
    max-width: 100px;
    vertical-align: middle;
    cursor: pointer;
  }
}
</style>
