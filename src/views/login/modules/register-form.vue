<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { RouteLocationNormalizedLoaded } from 'vue-router'

import { ElLoading } from 'element-plus'

import { Verify } from '@/components/captcha'
import { useIcon } from '@/hooks/web/useIcon'
import * as authUtil from '@/utils/auth'
import { register } from '@/api/login'

import { LoginFormTitle } from '../components'
import { LoginStateEnum, resolveLoginRedirect, useLoginState, useLoginTenant } from '../use-login'

defineOptions({ name: 'RegisterForm' })

const { t } = useI18n()
const { tenantEnable, tenantList, loadTenantList, validateTenant } = useLoginTenant()
const iconAvatar = useIcon({ icon: 'ep:avatar' })
const iconLock = useIcon({ icon: 'ep:lock' })
const formLogin = ref<FormInstance>()
const { handleBackLogin, getLoginState } = useLoginState()
const { currentRoute, push } = useRouter()
const redirect = ref<string>('')
const loginLoading = ref(false)
const verify = ref<InstanceType<typeof Verify>>()
const captchaType = ref('blockPuzzle') // blockPuzzle 滑块 clickWord 点击文字 pictureWord 文字验证码

const getShow = computed(() => unref(getLoginState) === LoginStateEnum.REGISTER)

/** 校验两次输入的密码一致 */
function equalToPassword(_rule, value) {
  if (registerData.registerForm.password !== value) {
    return Promise.reject(new Error('两次输入的密码不一致'))
  }
  return Promise.resolve()
}

const registerRules = {
  tenantId: [{ required: true, trigger: 'change', message: '请选择您所属的租户' }],
  username: [
    { required: true, trigger: 'blur', message: '请输入您的账号' },
    { min: 4, max: 30, message: '用户账号长度必须介于 4 和 30 之间', trigger: 'blur' }
  ],
  nickname: [
    { required: true, trigger: 'blur', message: '请输入您的昵称' },
    { min: 0, max: 30, message: '昵称长度必须介于 0 和 30 之间', trigger: 'blur' }
  ],
  password: [
    { required: true, trigger: 'blur', message: '请输入您的密码' },
    { min: 5, max: 20, message: '用户密码长度必须介于 5 和 20 之间', trigger: 'blur' },
    { pattern: /^[^<>"'|\\]+$/, message: '不能包含非法字符：< > " \' \\\ |', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, trigger: 'blur', message: '请再次输入您的密码' },
    { required: true, validator: equalToPassword, trigger: 'blur' }
  ]
}

const registerData = reactive({
  isShowPassword: false,
  captchaEnable: import.meta.env.VITE_APP_CAPTCHA_ENABLE,
  registerForm: {
    tenantId: undefined as number | undefined,
    nickname: '',
    username: '',
    password: '',
    confirmPassword: '',
    captchaVerification: ''
  }
})

const loading = ref() // ElLoading.service 返回的实例
// 注册进行中的同步锁：点击与验证码 success 重复回调只触发一次注册（与 LoginForm 一致）
let registerPending = false
/** 提交注册 */
async function handleRegister(params: any) {
  if (registerPending) {
    return
  }
  registerPending = true
  loginLoading.value = true
  try {
    const tenantValid = await validateTenant(formLogin.value, registerData.registerForm.tenantId)
    if (!tenantValid) {
      return
    }

    if (registerData.captchaEnable) {
      registerData.registerForm.captchaVerification = params.captchaVerification
    }

    // 校验表单
    const valid = await formLogin.value?.validate(() => undefined)
    if (!valid) {
      return
    }

    const res = await register(registerData.registerForm)
    if (!res) {
      return
    }
    loading.value = ElLoading.service({
      lock: true,
      text: '正在加载系统中...',
      background: 'rgba(0, 0, 0, 0.7)'
    })

    authUtil.removeLoginForm()

    authUtil.setToken(res)
    if (!redirect.value) {
      redirect.value = '/'
    }
    // 判断是否为SSO登录
    if (redirect.value.indexOf('sso') !== -1) {
      window.location.href = window.location.href.replace('/login?redirect=', '')
    } else {
      // 与账号登录一致：整串交给路由解析，原样保留 query、hash；只接受站内绝对路径
      await push(resolveLoginRedirect(redirect.value))
    }
  } finally {
    registerPending = false
    loginLoading.value = false
    // 校验失败、接口无返回或异常时，尚未创建 loading 实例
    loading.value?.close()
    loading.value = undefined
  }
}

/** 获取验证码 */
async function getCode() {
  if (registerPending) {
    return
  }
  // 情况一，未开启：则直接注册
  if (registerData.captchaEnable === 'false') {
    await handleRegister({})
  } else {
    // 情况二，已开启：则展示验证码；只有完成验证码的情况，才进行注册
    // 弹出验证码
    verify.value?.show()
  }
}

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
onMounted(async () => {
  registerData.registerForm.tenantId = await loadTenantList()
})
</script>

<template>
  <el-form
    v-show="getShow"
    ref="formLogin"
    :model="registerData.registerForm"
    :rules="registerRules"
    class="login-form"
    label-position="top"
    label-width="120px"
    size="large"
  >
    <el-row class="mx-[-10px]">
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <LoginFormTitle class="w-full" />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item v-if="tenantEnable" prop="tenantId">
          <el-select
            v-model="registerData.registerForm.tenantId"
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
      <el-col :span="24" class="px-10px">
        <el-form-item prop="username">
          <el-input
            v-model="registerData.registerForm.username"
            :placeholder="t('login.username')"
            autocomplete="username"
            size="large"
            :prefix-icon="iconAvatar"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="nickname">
          <el-input
            v-model="registerData.registerForm.nickname"
            placeholder="昵称"
            size="large"
            :prefix-icon="iconAvatar"
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="password">
          <el-input
            v-model="registerData.registerForm.password"
            type="password"
            autocomplete="new-password"
            :placeholder="t('login.password')"
            size="large"
            :prefix-icon="iconLock"
            show-password
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item prop="confirmPassword">
          <el-input
            v-model="registerData.registerForm.confirmPassword"
            type="password"
            size="large"
            autocomplete="new-password"
            :placeholder="t('login.checkPassword')"
            :prefix-icon="iconLock"
            show-password
          />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <el-button :loading="loginLoading" class="w-full" type="primary" @click="getCode()">
            {{ t('login.register') }}
          </el-button>
        </el-form-item>
      </el-col>
      <Verify
        v-if="registerData.captchaEnable === 'true'"
        ref="verify"
        :captchaType="captchaType"
        :imgSize="{ width: '400px', height: '200px' }"
        mode="pop"
        @success="handleRegister"
      />
    </el-row>
    <el-button class="w-full" @click="handleBackLogin()">{{ t('login.hasUser') }}</el-button>
  </el-form>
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
