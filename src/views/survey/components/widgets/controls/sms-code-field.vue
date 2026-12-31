<!-- 手机号的短信验证码：验证码输入框与获取按钮 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { useIntervalFn } from '@vueuse/core'

import { isSurveyMobile, normalizeAnswerText, readKey } from '../../schema'
import { useRenderContext } from '../context'

defineOptions({ name: 'SurveySmsCodeField' })

const props = defineProps<{
  question: SurveyQuestion // 手机号题
  mobile: string // 已填写的手机号
  disabled?: boolean // 是否不可填写
  invalid?: boolean // 是否校验不通过
}>()

const RESEND_SECONDS = 60 // 再次获取验证码的间隔秒数

const message = useMessage()
const { mode, sendSmsCode, smsCodes, smsSentTimes } = useRenderContext()

const sending = ref(false)
const now = ref(Date.now())

const code = computed(() => readKey(smsCodes.value, props.question.key) ?? '')
const normalizedMobile = computed(
  () => normalizeAnswerText(props.question.type, props.mobile) ?? ''
) // 去掉空格与横线的手机号
const countdown = computed(() => {
  const sentTime = readKey(smsSentTimes.value, props.question.key) ?? 0
  return Math.max(0, Math.ceil((sentTime - now.value) / 1000) + RESEND_SECONDS)
})
const buttonText = computed(() =>
  countdown.value > 0 ? `${countdown.value} 秒后重新获取` : '获取验证码'
)

/** 倒计时随组件卸载自动停止；翻页返回时按发送时间继续 */
const { pause, resume } = useIntervalFn(
  () => {
    now.value = Date.now()
    if (countdown.value === 0) {
      pause()
    }
  },
  1000,
  { immediate: countdown.value > 0 }
)

/** 更新验证码 */
function updateCode(value: string) {
  smsCodes.value = { ...smsCodes.value, [props.question.key]: value.trim() }
}

/** 获取验证码 */
async function handleSend() {
  if (mode.value === 'preview') {
    message.info('预览模式不发送真实短信')
    return
  }
  if (!isSurveyMobile(normalizedMobile.value)) {
    message.warning('请先填写正确的手机号')
    return
  }
  sending.value = true
  try {
    if (await sendSmsCode.value?.(props.question.key, normalizedMobile.value)) {
      now.value = Date.now()
      smsSentTimes.value = { ...smsSentTimes.value, [props.question.key]: now.value }
      resume()
      message.success('验证码已发送，请注意查收')
    }
  } finally {
    sending.value = false
  }
}

/** 手机号变化后，原来的验证码不再有效 */
watch(normalizedMobile, () => updateCode(''))
</script>

<template>
  <div class="mt-8px max-w-400px flex gap-8px">
    <ElInput
      class="min-w-0 flex-1"
      :model-value="code"
      :disabled="disabled"
      :aria-invalid="invalid || undefined"
      aria-label="短信验证码"
      autocomplete="one-time-code"
      inputmode="numeric"
      maxlength="10"
      placeholder="请输入短信验证码"
      @update:model-value="updateCode"
    />
    <ElButton
      class="flex-none"
      type="primary"
      plain
      :disabled="disabled || countdown > 0"
      :loading="sending"
      @click="handleSend"
    >
      {{ buttonText }}
    </ElButton>
  </div>
</template>
