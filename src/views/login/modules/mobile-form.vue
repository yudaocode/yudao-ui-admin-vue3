<script lang="ts" setup>
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import type { FormInstance } from 'element-plus'

import { ElLoading } from 'element-plus'

import { useIcon } from '@/hooks/web/useIcon'
import { setToken } from '@/utils/auth'
import { sendSmsCode, smsLogin } from '@/api/login'
import { useValidator } from '@/hooks/web/useValidator'

import { LoginFormTitle } from '../components'
import { LoginStateEnum, resolveLoginRedirect, useLoginState, useLoginTenant } from '../use-login'

defineOptions({ name: 'MobileForm' })

const { t } = useI18n()
const { required } = useValidator()
const message = useMessage()
const { currentRoute, push } = useRouter()
const formSmsLogin = ref<FormInstance>()
const loginLoading = ref(false)
const { tenantEnable, tenantList, loadTenantList, validateTenant } = useLoginTenant()
const iconCellphone = useIcon({ icon: 'ep:cellphone' })
const iconCircleCheck = useIcon({ icon: 'ep:circle-check' })
const { handleBackLogin, getLoginState } = useLoginState()
const getShow = computed(() => unref(getLoginState) === LoginStateEnum.MOBILE)

const rules = {
  tenantId: [required()],
  mobileNumber: [required()],
  code: [required()]
}
const loginData = reactive({
  codeImg: '',
  token: '',
  loading: {
    signIn: false
  },
  loginForm: {
    uuid: '',
    tenantId: undefined as number | undefined,
    mobileNumber: '',
    code: ''
  }
})
const smsVO = reactive({
  smsCode: {
    mobile: '',
    scene: 21
  },
  loginSms: {
    mobile: '',
    code: ''
  }
})
const mobileCodeTimer = ref(0)
const redirect = ref<string>('')

/** 发送登录短信验证码 */
async function getSmsCode() {
  const tenantValid = await validateTenant(formSmsLogin.value, loginData.loginForm.tenantId)
  if (!tenantValid) {
    return
  }
  smsVO.smsCode.mobile = loginData.loginForm.mobileNumber
  await sendSmsCode(smsVO.smsCode).then(async () => {
    message.success(t('login.SmsSendMsg'))
    // 设置倒计时
    mobileCodeTimer.value = 60
    let msgTimer = setInterval(() => {
      mobileCodeTimer.value = mobileCodeTimer.value - 1
      if (mobileCodeTimer.value <= 0) {
        clearInterval(msgTimer)
      }
    }, 1000)
  })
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

/** 登录 */
async function signIn() {
  const tenantValid = await validateTenant(formSmsLogin.value, loginData.loginForm.tenantId)
  if (!tenantValid) {
    return
  }
  // 校验表单
  const valid = await formSmsLogin.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  ElLoading.service({
    lock: true,
    text: '正在加载系统中...',
    background: 'rgba(0, 0, 0, 0.7)'
  })
  loginLoading.value = true
  smsVO.loginSms.mobile = loginData.loginForm.mobileNumber
  smsVO.loginSms.code = loginData.loginForm.code
  await smsLogin(smsVO.loginSms)
    .then(async (res) => {
      setToken(res)
      if (!redirect.value) {
        redirect.value = '/'
      }
      // 整串交给路由解析，原样保留 query、hash（{ path } 形式会丢弃 query 并重复编码 hash）；只接受站内绝对路径
      push(resolveLoginRedirect(redirect.value))
    })
    .catch(() => {})
    .finally(() => {
      loginLoading.value = false
      setTimeout(() => {
        const loadingInstance = ElLoading.service()
        loadingInstance.close()
      }, 400)
    })
}

/** 初始化 */
onMounted(async () => {
  loginData.loginForm.tenantId = await loadTenantList()
})
</script>

<template>
  <el-form
    v-show="getShow"
    ref="formSmsLogin"
    :model="loginData.loginForm"
    :rules="rules"
    class="login-form"
    label-position="top"
    label-width="120px"
    size="large"
  >
    <el-row class="mx-[-10px]">
      <!-- 租户名 -->
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <LoginFormTitle class="w-full" />
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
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
      <!-- 手机号 -->
      <el-col :span="24" class="px-10px">
        <el-form-item prop="mobileNumber">
          <el-input
            v-model="loginData.loginForm.mobileNumber"
            :placeholder="t('login.mobileNumberPlaceholder')"
            :prefix-icon="iconCellphone"
          />
        </el-form-item>
      </el-col>
      <!-- 验证码 -->
      <el-col :span="24" class="px-10px">
        <el-form-item prop="code">
          <el-row :gutter="5" justify="space-between" style="width: 100%">
            <el-col :span="24">
              <el-input
                v-model="loginData.loginForm.code"
                :placeholder="t('login.codePlaceholder')"
                :prefix-icon="iconCircleCheck"
              >
                <!-- <el-button class="w-[100%]"> -->
                <template #append>
                  <span
                    v-if="mobileCodeTimer <= 0"
                    class="getMobileCode"
                    style="cursor: pointer"
                    @click="getSmsCode"
                  >
                    {{ t('login.getSmsCode') }}
                  </span>
                  <span v-if="mobileCodeTimer > 0" class="getMobileCode" style="cursor: pointer">
                    {{ mobileCodeTimer }}秒后可重新获取
                  </span>
                </template>
              </el-input>
              <!-- </el-button> -->
            </el-col>
          </el-row>
        </el-form-item>
      </el-col>
      <!-- 登录按钮 / 返回按钮 -->
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <el-button :loading="loginLoading" class="w-full" type="primary" @click="signIn()">
            {{ t('login.login') }}
          </el-button>
        </el-form-item>
      </el-col>
      <el-col :span="24" class="px-10px">
        <el-form-item>
          <el-button :loading="loginLoading" class="w-full" @click="handleBackLogin()">
            {{ t('login.backLogin') }}
          </el-button>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>

<style lang="scss" scoped>
:deep(.anticon) {
  &:hover {
    color: var(--el-color-primary) !important;
  }
}

.smsbtn {
  margin-top: 33px;
}
</style>
