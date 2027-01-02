<!-- 修改查询到的答卷 -->
<script lang="ts" setup>
import type { SurveyShareQueryAnswerDetailRespVO } from '@/api/survey/share/query'
import type { SurveyAnswers } from '@/api/survey/types'

import type { RequestByToken } from './use-query-token'

import { getShareAreaTree } from '@/api/survey/share'
import { getSurveyShareQueryAnswer, updateSurveyShareQueryAnswer } from '@/api/survey/share/query'
import { getErrorCode, getErrorMessage } from '@/config/axios/error'
import { SurveyShareErrorCodeEnum } from '@/utils/constants'
import { SurveyRenderer } from '@/views/survey/components/widgets'

import { getChangedAnswers } from './helper'

defineOptions({ name: 'SurveyShareQueryAnswerForm' })

const props = defineProps<{
  answer: SurveyShareQueryAnswerDetailRespVO // 答卷详情
  conditions: SurveyAnswers // 查询该答卷时的条件
  requestByToken: RequestByToken // 携带访问凭证请求
}>()

const emit = defineEmits<{
  cancel: []
  saved: []
}>()

const QUOTA_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.QUOTA_FULL,
  SurveyShareErrorCodeEnum.QUOTA_CROSS_FULL,
  SurveyShareErrorCodeEnum.BOOKING_SLOT_EXPIRED
]

const message = useMessage()

const answers = shallowRef<SurveyAnswers>({ ...props.answer.answers })
const quotas = shallowRef(props.answer.quotas)
const serverTime = Date.now() // 查询接口不返回服务端时间，时段是否截止由提交时的校验兜底
const submitting = ref(false)

/** 刷新名额余量，已修改的内容保持不变 */
async function refreshQuotas() {
  try {
    const data = await props.requestByToken((shareToken) =>
      getSurveyShareQueryAnswer(shareToken, {
        conditions: props.conditions,
        answerId: props.answer.answerId
      })
    )
    quotas.value = data.quotas
  } catch (error) {
    console.warn('名额余量刷新失败', error)
  }
}

/** 保存修改 */
async function handleSubmit(data: SurveyAnswers) {
  if (submitting.value) {
    return
  }
  const changes = getChangedAnswers(props.answer, data)
  if (Object.keys(changes).length === 0) {
    message.info('没有需要保存的修改')
    return
  }
  submitting.value = true
  try {
    await props.requestByToken((shareToken) =>
      updateSurveyShareQueryAnswer(shareToken, {
        conditions: props.conditions,
        answerId: props.answer.answerId,
        answers: changes
      })
    )
    emit('saved')
  } catch (error) {
    const code = getErrorCode(error)
    message.error(
      code === SurveyShareErrorCodeEnum.ANSWER_NOT_EXISTS
        ? '答卷已变化或不可修改，请重新查询'
        : getErrorMessage(error, '网络异常，修改尚未保存，请稍后重试')
    )
    if (code !== undefined && QUOTA_ERRORS.includes(code)) {
      await refreshQuotas()
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <div class="answer-form__toolbar">
      <span>修改后请点击页面底部的保存按钮</span>
      <ElButton link type="primary" :disabled="submitting" @click="emit('cancel')">
        取消修改
      </ElButton>
    </div>
    <!-- 保存过程中不能继续作答，避免新输入的内容丢失 -->
    <div :inert="submitting">
      <SurveyRenderer
        class="answer-form__renderer"
        mode="edit"
        :schema="answer.schema"
        :model-value="answers"
        :fields="answer.fields"
        :quotas="quotas"
        :server-time="serverTime"
        :submitting="submitting"
        submit-text="保存修改"
        :load-area-tree="getShareAreaTree"
        @update:model-value="answers = $event"
        @submit="handleSubmit"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.answer-form {
  &__toolbar {
    display: flex;
    padding: 0 24px;
    font-size: 13px;
    color: var(--survey-text-secondary);
    justify-content: space-between;
    gap: 12px;
  }

  // 答卷嵌在页面内，不重复展示问卷背景
  &__renderer {
    padding: 0;
    background: none;
  }
}
</style>
