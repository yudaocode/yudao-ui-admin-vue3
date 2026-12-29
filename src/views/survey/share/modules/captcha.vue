<!-- 滑块验证；组件体积较大，需要验证时才加载 -->
<script lang="ts" setup>
import type { Component } from 'vue'

import type { CaptchaRespVO } from '@/components/captcha/utils/request'

import { SHARE_REQUEST_CONFIG } from '@/api/survey/share'
import { captchaRequestKey } from '@/components/captcha/utils/request'
import request from '@/config/axios'
import { getErrorMessage } from '@/config/axios/error'

defineOptions({ name: 'SurveyCaptcha' })

const emit = defineEmits<{ success: [captchaVerification: string] }>()

const CAPTCHA_ERROR_CODE = 'REQUEST_ERROR' // 请求未得到验证码响应
const CAPTCHA_ERROR_MESSAGE = '验证码请求失败，请稍后重试'

provide(captchaRequestKey, {
  getCode: (data) => postCaptcha('/system/captcha/get', data),
  reqCheck: (data) => postCaptcha('/system/captcha/check', data)
})

const message = useMessage()
const verifyComponent = shallowRef<Component>()
const verifyRef = ref()

/** 请求验证码接口；失败时转为失败响应，由滑块组件展示并允许刷新 */
async function postCaptcha(url: string, data: any): Promise<CaptchaRespVO> {
  try {
    // 正常时为验证码响应，没有 repCode 时为 CommonResult
    const res: any = await request.postOriginal({ ...SHARE_REQUEST_CONFIG, url, data })
    return res?.repCode
      ? res
      : { repCode: CAPTCHA_ERROR_CODE, repMsg: res?.msg || CAPTCHA_ERROR_MESSAGE }
  } catch (error) {
    return {
      repCode: CAPTCHA_ERROR_CODE,
      repMsg: getErrorMessage(error, CAPTCHA_ERROR_MESSAGE)
    }
  }
}

/** 弹出滑块验证 */
async function show() {
  try {
    verifyComponent.value ??= (await import('@/components/captcha')).Verify
  } catch {
    message.error('验证组件加载失败，请检查网络后重试')
    return
  }
  await nextTick()
  verifyRef.value?.show()
}

/** 供父组件弹出验证 */
defineExpose({ show })
</script>

<template>
  <component
    :is="verifyComponent"
    v-if="verifyComponent"
    ref="verifyRef"
    captcha-type="blockPuzzle"
    :img-size="{ width: '310px', height: '155px' }"
    mode="pop"
    @success="emit('success', $event.captchaVerification)"
  />
</template>
