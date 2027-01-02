<!-- 按条件查询答卷，允许修改时可以直接修改查询到的答卷 -->
<script lang="ts" setup>
import type { DatePickerType } from 'element-plus'

import type {
  SurveyShareQueryAnswerDetailRespVO,
  SurveyShareQueryAnswerRespVO,
  SurveyShareQueryRespVO
} from '@/api/survey/share/query'
import type { SurveyAnswers, SurveySchema } from '@/api/survey/types'

import { getShareAreaTree } from '@/api/survey/share'
import { getSurveyShareQueryAnswer, getSurveyShareQueryAnswerList } from '@/api/survey/share/query'
import { getErrorCode, getErrorMessage } from '@/config/axios/error'
import { toPlainText } from '@/utils'
import {
  SurveyAnswerAuditStatusEnum,
  SurveyAnswerAuditStatusOptions,
  SurveyPaginationModeEnum,
  SurveyQuestionTypeEnum,
  SurveyShareErrorCodeEnum,
  SurveyShareQueryFieldPermissionEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { SurveyCheckInVoucher } from '@/views/survey/components/form'
import { getDateFormat, parseSchema } from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'

import SurveyShareQueryAnswerForm from './answer-form.vue'
import { getConditionError, getConditionValue, QUERY_ANSWER_MAX_COUNT } from './helper'
import { useQueryToken } from './use-query-token'

defineOptions({ name: 'SurveyShareQueryAnswerList' })

const props = defineProps<{
  info: SurveyShareQueryRespVO // 查询页信息
  queryCode: string // 查询码
}>()

const PASSWORD_PARAM = 'password' // 链接中的查询密码参数

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { password, passwordRequired, getToken, confirmToken, requestByToken } = useQueryToken(
  props.queryCode,
  props.info
)

const loading = ref(false)
const error = ref('')
const notFound = ref(false) // 没有匹配的答卷，或查询密码不正确
const conditions = shallowRef<SurveyAnswers>() // 查询成功时的条件，修改时使用，不受输入框变化影响
const answerList = shallowRef<SurveyShareQueryAnswerRespVO[]>([])
const answerId = ref<number>() // 当前查看的答卷编号
const detail = shallowRef<SurveyShareQueryAnswerDetailRespVO>() // 正在修改的答卷，点击修改时加载；为空时只读展示
const detailLoading = ref(false)
const formData = reactive<Record<string, string>>({})

// 每份答卷按提交时的版本展示
const current = computed(() => {
  const answer = answerList.value.find((item) => item.answerId === answerId.value)
  return answer && { ...answer, schema: buildAnswerSchema(answer.schema) }
})
const currentAudit = computed(() =>
  current.value && current.value.auditStatus !== SurveyAnswerAuditStatusEnum.NONE
    ? SurveyAnswerAuditStatusOptions.find((item) => item.value === current.value?.auditStatus)
    : undefined
) // 当前答卷的审核状态，无需审核时不展示
const notFoundText = computed(() =>
  passwordRequired.value
    ? '没有找到符合条件的答卷，请检查查询条件和密码'
    : '没有找到符合条件的答卷，请检查查询条件'
)

/** 构建答卷的展示内容：使用查询页的外观，单页展示全部题目 */
function buildAnswerSchema(schema: SurveySchema): SurveySchema {
  return {
    ...parseSchema(schema),
    style: { ...props.info.style, paginationMode: SurveyPaginationModeEnum.SINGLE }
  }
}

/** 获取条件输入框类型，手机上弹出对应键盘 */
function getInputMode(type: string): 'decimal' | 'email' | 'tel' | 'text' {
  switch (type) {
    case SurveyQuestionTypeEnum.INPUT_NUMBER:
      return 'decimal'
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
      return 'tel'
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
      return 'email'
    default:
      return 'text'
  }
}

/** 校验查询条件与密码，返回首个错误提示 */
function getFormError(): string {
  for (const item of props.info.conditions) {
    const conditionError = getConditionError(item, formData[item.questionKey])
    if (conditionError) {
      return conditionError
    }
  }
  return passwordRequired.value && !password.value ? '请输入查询密码' : ''
}

/** 按条件加载答卷；没有匹配的答卷与密码错误时，服务端都返回空列表 */
async function loadAnswerList(data: SurveyAnswers, selectedId?: number) {
  loading.value = true
  error.value = ''
  notFound.value = false
  detail.value = undefined
  answerList.value = []
  try {
    const list = await requestByToken((shareToken) =>
      getSurveyShareQueryAnswerList(shareToken, { conditions: data })
    )
    confirmToken(list.length > 0)
    conditions.value = data
    answerList.value = list
    answerId.value = (list.find((item) => item.answerId === selectedId) ?? list[0])?.answerId
    notFound.value = list.length === 0
  } catch (e) {
    error.value = getErrorMessage(e, '网络异常，请稍后重试')
  } finally {
    loading.value = false
  }
}

/** 查询 */
async function handleQuery() {
  if (loading.value || detailLoading.value) {
    return
  }
  error.value = getFormError()
  if (error.value) {
    return
  }
  await loadAnswerList(
    Object.fromEntries(
      props.info.conditions.map((item) => [
        item.questionKey,
        getConditionValue(item.type, formData[item.questionKey])
      ])
    )
  )
}

/** 修改当前答卷，进入前加载字段权限与名额余量 */
async function handleEdit() {
  if (!conditions.value || answerId.value === undefined) {
    return
  }
  const reqVO = { conditions: conditions.value, answerId: answerId.value }
  detailLoading.value = true
  try {
    const data = await requestByToken((shareToken) => getSurveyShareQueryAnswer(shareToken, reqVO))
    // 旧版本的答卷可能不含可修改的题目
    if (!Object.values(data.fields).includes(SurveyShareQueryFieldPermissionEnum.WRITE)) {
      message.warning('这份答卷没有可修改的题目')
      return
    }
    detail.value = { ...data, schema: buildAnswerSchema(data.schema) }
  } catch (e) {
    message.error(
      getErrorCode(e) === SurveyShareErrorCodeEnum.ANSWER_NOT_EXISTS
        ? '答卷已变化或不可修改，请重新查询'
        : getErrorMessage(e, '网络异常，请稍后重试')
    )
  } finally {
    detailLoading.value = false
  }
}

/** 保存修改后，重新查询最新的答卷 */
async function handleSaved() {
  message.success('修改已保存')
  if (conditions.value) {
    await loadAnswerList(conditions.value, answerId.value)
  }
}

/** 获取链接参数，重复的参数取第一个 */
function getQueryParam(key: string): string {
  const value = route.query[key]
  return String((Array.isArray(value) ? value[0] : value) ?? '')
}

/** 按链接参数回填条件与密码，返回是否有回填；选择题可以传选项标识或选项文字 */
function fillByQuery(): boolean {
  let filled = false
  for (const { options, questionKey } of props.info.conditions) {
    const param = getQueryParam(questionKey)
    const value = options?.length
      ? options.find((item) => item.key === param || toPlainText(item.label) === param)?.key
      : param
    if (param && value) {
      formData[questionKey] = value
      filled = true
    }
  }
  const passwordParam = getQueryParam(PASSWORD_PARAM)
  if (passwordRequired.value && passwordParam) {
    password.value = passwordParam
    filled = true
  }
  return filled
}

/** 初始化：链接参数齐备时直接查询，否则等待补全 */
onMounted(async () => {
  const filled = fillByQuery()
  // 密码移出地址栏，避免留在历史记录或随链接转发
  if (PASSWORD_PARAM in route.query) {
    const { [PASSWORD_PARAM]: _, ...rest } = route.query
    await router.replace({ query: rest })
  }
  if (filled && !getFormError()) {
    await handleQuery()
  } else if (!passwordRequired.value) {
    try {
      await getToken()
    } catch {
      // 提前换取凭证失败时不提示，查询时会再次换取
    }
  }
})
</script>

<template>
  <div>
    <form class="answer-list__form" @submit.prevent="handleQuery">
      <div v-for="item in info.conditions" :key="item.questionKey">
        <div class="mb-4px">{{ toPlainText(item.title) }}</div>
        <ElSelect
          v-if="item.options?.length"
          v-model="formData[item.questionKey]"
          class="w-full"
          size="large"
          placeholder="请选择"
          :disabled="loading"
          :teleported="false"
          :aria-label="toPlainText(item.title)"
        >
          <ElOption
            v-for="option in item.options"
            :key="option.key"
            :label="toPlainText(option.label)"
            :value="option.key"
          />
        </ElSelect>
        <ElDatePicker
          v-else-if="item.type === SurveyQuestionTypeEnum.DATE"
          v-model="formData[item.questionKey]"
          class="!w-full"
          size="large"
          :type="(item.granularity ?? 'date') as DatePickerType"
          :value-format="getDateFormat(item.granularity ?? 'date')"
          placeholder="请选择日期"
          :disabled="loading"
          :teleported="false"
          :aria-label="toPlainText(item.title)"
        />
        <ElInput
          v-else
          v-model="formData[item.questionKey]"
          size="large"
          autocomplete="off"
          maxlength="200"
          placeholder="请输入"
          :disabled="loading"
          :inputmode="getInputMode(item.type)"
          :aria-label="toPlainText(item.title)"
        />
      </div>
      <div v-if="passwordRequired">
        <div class="mb-4px">查询密码</div>
        <ElInput
          v-model="password"
          type="password"
          size="large"
          show-password
          autocomplete="off"
          maxlength="32"
          placeholder="请输入查询密码"
          aria-label="查询密码"
          :disabled="loading"
        />
      </div>
      <div v-if="error" class="text-13px text-[var(--el-color-danger)]" role="alert">
        {{ error }}
      </div>
      <ElButton
        type="primary"
        size="large"
        native-type="submit"
        :loading="loading"
        :disabled="detailLoading"
      >
        查询
      </ElButton>
    </form>
    <div v-if="notFound" class="answer-list__empty" role="status">{{ notFoundText }}</div>
    <div v-else-if="current" class="answer-list__result">
      <div
        v-if="answerList.length >= QUERY_ANSWER_MAX_COUNT"
        class="px-24px pb-8px text-13px text-[var(--survey-text-secondary)]"
        role="status"
      >
        最多显示 {{ QUERY_ANSWER_MAX_COUNT }} 份答卷，如需查看更多请联系发布者
      </div>
      <template v-if="!detail">
        <div class="answer-list__tabs">
          <div
            v-if="answerList.length > 1"
            class="answer-list__options"
            role="group"
            aria-label="选择答卷"
          >
            <button
              v-for="item in answerList"
              :key="item.answerId"
              type="button"
              class="answer-list__tab"
              :class="{ 'is-active': item.answerId === answerId }"
              :aria-pressed="item.answerId === answerId"
              :disabled="detailLoading"
              @click="answerId = item.answerId"
            >
              {{ formatDateTime(item.endTime) }}
            </button>
          </div>
          <span v-else>提交于 {{ formatDateTime(current.endTime) }}</span>
          <ElButton
            v-if="info.allowUpdate"
            type="primary"
            plain
            :loading="detailLoading"
            @click="handleEdit"
          >
            修改
          </ElButton>
        </div>
        <div v-if="currentAudit" class="mt-12px px-24px text-14px">
          <span class="text-[var(--survey-text-secondary)]">审核状态：</span>
          <ElTag :type="currentAudit.tagType">{{ currentAudit.label }}</ElTag>
          <div v-if="current.reviewRemark" class="mt-8px whitespace-pre-wrap break-words">
            <span class="text-[var(--survey-text-secondary)]">审核意见：</span>
            {{ current.reviewRemark }}
          </div>
        </div>
        <div v-if="current.checkInCode" class="mt-16px px-24px">
          <SurveyCheckInVoucher :code="current.checkInCode" :check-in-time="current.checkInTime" />
        </div>
        <SurveyRenderer
          :key="answerId"
          class="answer-list__renderer"
          mode="readonly"
          :schema="current.schema"
          :model-value="current.answers"
          :load-area-tree="getShareAreaTree"
        />
      </template>
      <SurveyShareQueryAnswerForm
        v-else-if="conditions"
        :answer="detail"
        :conditions="conditions"
        :request-by-token="requestByToken"
        @cancel="detail = undefined"
        @saved="handleSaved"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.answer-list {
  &__form {
    display: grid;
    padding: 0 24px 24px;
    background: var(--survey-surface);
    border-radius: 0 0 8px 8px;
    gap: 16px;
  }

  &__empty,
  &__result {
    padding: 16px 0;
    margin-top: 16px;
    background: var(--survey-surface);
    border-radius: 8px;
  }

  &__empty {
    color: var(--survey-text-secondary);
    text-align: center;
  }

  &__tabs {
    display: flex;
    padding: 0 24px;
    color: var(--survey-text-secondary);
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  &__options {
    display: flex;
    min-width: 0;
    overflow-x: auto;
    gap: 16px;
  }

  &__tab {
    min-height: 44px;
    padding: 0;
    color: var(--survey-text);
    white-space: nowrap;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;

    &.is-active {
      color: var(--survey-primary);
      border-bottom-color: var(--survey-primary);
    }
  }

  // 结果嵌在页面内，不重复展示问卷背景
  &__result &__renderer {
    padding: 0;
    background: none;
  }
}
</style>
