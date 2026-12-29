<!-- 提交结果页：感谢、跳转、投票、测评、甄别与重复提交 -->
<script lang="ts" setup>
import type { SurveySubmitRespVO } from '@/api/survey/types'

import { useIntervalFn } from '@vueuse/core'

import { toPlainText } from '@/utils'
import { SurveyResultTypeEnum, SurveySubmitOutcomeEnum } from '@/utils/constants'
import { isUrl } from '@/utils/validator'

import EvaluationResult from './evaluation-result.vue'
import Panel from './panel.vue'
import VoteResult from './vote-result.vue'

defineOptions({ name: 'SurveySubmitResult' })

const props = defineProps<{
  color: string // 主色，用于图表
  result: SurveySubmitRespVO // 提交结果
}>()

const REDIRECT_SECONDS = 3 // 自动跳转前的等待秒数
const DUPLICATED_MESSAGE = '答卷已提交，无需重复提交'

const countdown = ref(REDIRECT_SECONDS)
const isDuplicated = computed(() => props.result.outcome === SurveySubmitOutcomeEnum.DUPLICATED)
const header = computed(() => {
  switch (props.result.outcome) {
    case SurveySubmitOutcomeEnum.SCREENED_OUT:
      return {
        title: '感谢你的参与',
        icon: 'ep:info-filled'
      }
    case SurveySubmitOutcomeEnum.DUPLICATED:
      return {
        title: '感谢你的参与',
        icon: 'ep:circle-check-filled'
      }
    default:
      return {
        title: '提交成功',
        icon: 'ep:circle-check-filled'
      }
  }
})
const description = computed(() =>
  isDuplicated.value ? DUPLICATED_MESSAGE : toPlainText(props.result.message ?? '')
)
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

/** 有跳转地址时开始倒计时 */
onMounted(() => {
  if (redirectUrl.value) {
    resume()
  }
})
</script>

<template>
  <Panel class="submit-result" :title="header.title" :icon="header.icon" :description="description">
    <template v-if="!isDuplicated">
      <EvaluationResult v-if="result.evaluation" :evaluation="result.evaluation" :color="color" />
      <VoteResult v-if="result.votes?.length" :votes="result.votes" />
    </template>
    <div v-if="redirectUrl" class="submit-result__redirect">
      <div v-if="isActive" class="submit-result__tip">
        {{ Math.max(0, countdown) }} 秒后自动跳转
      </div>
      <ElButton type="primary" @click="redirect">继续前往</ElButton>
      <ElButton v-if="isActive" @click="pause()">取消自动跳转</ElButton>
    </div>
    <slot></slot>
  </Panel>
</template>

<style lang="scss" scoped>
.submit-result {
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
