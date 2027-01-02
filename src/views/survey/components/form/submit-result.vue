<!-- 提交结果页：感谢、核销凭证、编号、跳转、投票、测评、甄别与重复提交 -->
<script lang="ts" setup>
import type { SurveySubmitRespVO } from '@/api/survey/types'

import { useIntervalFn } from '@vueuse/core'

import { toPlainText } from '@/utils'
import { SurveyResultTypeEnum, SurveySubmitOutcomeEnum } from '@/utils/constants'
import { isUrl } from '@/utils/validator'
import { vSurveyHtml } from '@/views/survey/components/widgets'
import { useSurveyText } from '@/views/survey/utils'

import CheckInVoucher from './check-in-voucher.vue'
import EvaluationResult from './evaluation-result.vue'
import GeneratedCodes from './generated-codes.vue'
import Panel from './panel.vue'
import VoteResult from './vote-result.vue'

defineOptions({ name: 'SurveySubmitResult' })

const props = defineProps<{
  color: string // 主色，用于图表
  result: SurveySubmitRespVO // 提交结果
}>()

const REDIRECT_SECONDS = 3 // 自动跳转前的等待秒数

const t = useSurveyText()

const countdown = ref(REDIRECT_SECONDS)
const isDuplicated = computed(() => props.result.outcome === SurveySubmitOutcomeEnum.DUPLICATED)
const header = computed(() => {
  switch (props.result.outcome) {
    case SurveySubmitOutcomeEnum.SCREENED_OUT:
      return {
        title: t('thanksTitle'),
        icon: 'ep:info-filled'
      }
    case SurveySubmitOutcomeEnum.DUPLICATED:
      return {
        title: t('thanksTitle'),
        icon: 'ep:circle-check-filled'
      }
    default:
      return {
        title: t('submitSuccess'),
        icon: 'ep:circle-check-filled'
      }
  }
})
const richMessage = computed(() => {
  const text = props.result.message ?? ''
  return !isDuplicated.value && /<[a-z][^>]*>/i.test(text) ? text : ''
}) // 富文本提示；纯文本由 description 展示，以保留换行
const description = computed(() => {
  if (isDuplicated.value) {
    return t('submitDuplicated')
  }
  if (richMessage.value) {
    return ''
  }
  const isScreenedOut = props.result.outcome === SurveySubmitOutcomeEnum.SCREENED_OUT
  return (
    toPlainText(props.result.message) || t(isScreenedOut ? 'submitScreenedOut' : 'submitThanks')
  )
})
const imageUrl = computed(() => {
  const url = props.result.resultImageUrl ?? ''
  return !isDuplicated.value && (isUrl(url) || /^\/(?![/\\])/.test(url)) ? url : ''
}) // 配图地址，只接受 http(s) 地址或站内路径
const redirectUrl = computed(() => {
  const url = props.result.redirectUrl ?? ''
  return !isDuplicated.value &&
    props.result.resultType === SurveyResultTypeEnum.REDIRECT &&
    isUrl(url)
    ? url
    : ''
})

/** 前往跳转地址 */
function redirect() {
  window.location.assign(redirectUrl.value)
}

/** 倒计时随组件卸载自动停止 */
const { isActive, pause, resume } = useIntervalFn(
  () => {
    countdown.value--
    if (countdown.value <= 0) {
      pause()
      redirect()
    }
  },
  1000,
  { immediate: false }
)

/** 有跳转地址时开始倒计时；生成了编号或核销码时不自动跳转，避免来不及保存 */
onMounted(() => {
  const { checkInCode, generatedCodes } = props.result
  if (redirectUrl.value && !generatedCodes?.length && !checkInCode) {
    resume()
  }
})
</script>

<template>
  <Panel class="submit-result" :title="header.title" :icon="header.icon" :description="description">
    <template #cover>
      <img v-if="imageUrl" :src="imageUrl" alt="" class="submit-result__image" />
    </template>
    <div v-if="richMessage" v-survey-html="richMessage" class="submit-result__message"></div>
    <CheckInVoucher v-if="result.checkInCode" class="mt-24px" :code="result.checkInCode" />
    <GeneratedCodes v-if="result.generatedCodes?.length" :codes="result.generatedCodes" />
    <template v-if="!isDuplicated">
      <EvaluationResult v-if="result.evaluation" :evaluation="result.evaluation" :color="color" />
      <VoteResult v-if="result.votes?.length" :votes="result.votes" />
    </template>
    <div v-if="redirectUrl" class="submit-result__redirect">
      <div v-if="isActive" class="submit-result__tip">
        {{ t('redirectCountdown', { seconds: Math.max(0, countdown) }) }}
      </div>
      <ElButton type="primary" @click="redirect">{{ t('redirectNow') }}</ElButton>
      <ElButton v-if="isActive" @click="pause()">{{ t('redirectCancel') }}</ElButton>
    </div>
    <slot></slot>
  </Panel>
</template>

<style lang="scss" scoped>
.submit-result {
  &__image {
    display: block;
    max-width: 100%;
    max-height: 280px;
    margin: 0 auto 20px;
    border-radius: 8px;
    object-fit: contain;
    break-inside: avoid;
  }

  &__message {
    margin-top: 8px;
    line-height: 1.6;
    color: var(--survey-text-secondary);
    overflow-wrap: anywhere;

    :deep(p) {
      margin: 0 0 8px;
    }

    // 面板内容居中，列表与表格整体居中、内部左对齐
    :deep(ul),
    :deep(ol) {
      width: fit-content;
      max-width: 100%;
      padding-left: 24px;
      margin: 0 auto 8px;
      text-align: left;
      box-sizing: border-box;
    }

    :deep(table) {
      max-width: 100%;
      margin: 0 auto 8px;
      border-collapse: collapse;
    }

    :deep(td),
    :deep(th) {
      padding: 6px 10px;
      border: 1px solid var(--survey-border);
    }

    :deep(img) {
      height: auto;
      max-width: 100%;
    }

    :deep(a) {
      color: var(--survey-primary);
    }
  }

  &__tip {
    margin: 8px 0 12px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__redirect {
    margin-top: 24px;
  }
}

@media print {
  // 只打印结果内容，操作按钮（含插槽传入的）与跳转提示不打印
  .submit-result :deep(.el-button),
  .submit-result__redirect {
    display: none;
  }
}
</style>
