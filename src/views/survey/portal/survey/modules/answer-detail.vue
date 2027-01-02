<!-- 我的答卷详情，多次提交时可以切换 -->
<script lang="ts" setup>
import type {
  SurveyPortalAnswerDetailRespVO,
  SurveyPortalAnswerRespVO
} from '@/api/survey/portal/answer'
import type { SurveyPortalRespVO } from '@/api/survey/portal/survey'

import { getPortalAnswer, getPortalAnswerList } from '@/api/survey/portal/answer'
import { getAreaTree } from '@/api/system/area'
import {
  DICT_TYPE,
  SurveyAnswerAuditStatusEnum,
  SurveyAnswerAuditStatusOptions,
  SurveyAnswerStatusEnum,
  SurveyPaginationModeEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { SurveyCheckInVoucher } from '@/views/survey/components/form'
import { parseSchema } from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'

defineOptions({ name: 'SurveyPortalAnswerDetail' })

const dialogVisible = ref(false)
const loading = ref(false)
const failed = ref(false)
const survey = ref<SurveyPortalRespVO>()
const answers = ref<SurveyPortalAnswerRespVO[]>([])
const clientAnswerId = ref<string>()
const detail = ref<SurveyPortalAnswerDetailRespVO>()
const current = computed(() =>
  answers.value.find((item) => item.clientAnswerId === clientAnswerId.value)
)
const audit = computed(() =>
  detail.value && detail.value.auditStatus !== SurveyAnswerAuditStatusEnum.NONE
    ? SurveyAnswerAuditStatusOptions.find((item) => item.value === detail.value?.auditStatus)
    : undefined
) // 审核状态，无需审核时不展示
const schema = computed(() => {
  if (!detail.value) {
    return undefined
  }
  const data = parseSchema(detail.value.schema)
  return {
    ...data,
    style: { ...data.style, paginationMode: SurveyPaginationModeEnum.SINGLE }
  }
})

/** 加载答卷 */
async function handleDetail() {
  if (!survey.value || !clientAnswerId.value) {
    return
  }
  loading.value = true
  failed.value = false
  detail.value = undefined
  try {
    detail.value = await getPortalAnswer(survey.value.surveyId, clientAnswerId.value)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 加载提交记录，默认展示最近一份 */
async function handleLoad() {
  if (!survey.value) {
    return
  }
  loading.value = true
  failed.value = false
  try {
    answers.value = await getPortalAnswerList(survey.value.surveyId)
    clientAnswerId.value = answers.value[0]?.clientAnswerId
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
  await handleDetail()
}

/** 打开弹窗 */
async function open(row: SurveyPortalRespVO) {
  survey.value = row
  answers.value = []
  clientAnswerId.value = undefined
  detail.value = undefined
  dialogVisible.value = true
  await handleLoad()
}

/** 供父组件打开答卷弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="我的答卷" width="860">
    <div v-loading="loading" class="min-h-240px">
      <ElResult v-if="failed" icon="error" title="答卷加载失败">
        <template #extra>
          <ElButton @click="clientAnswerId ? handleDetail() : handleLoad()">重试</ElButton>
        </template>
      </ElResult>
      <ElEmpty v-else-if="!loading && answers.length === 0" description="没有可以查看的答卷" />
      <template v-else-if="survey && current">
        <div class="mb-12px flex flex-wrap items-center gap-14px text-13px">
          <ElSelect
            v-if="answers.length > 1"
            v-model="clientAnswerId"
            class="!w-240px"
            @change="handleDetail"
          >
            <ElOption
              v-for="item in answers"
              :key="item.clientAnswerId"
              :label="formatDateTime(item.endTime)"
              :value="item.clientAnswerId"
            />
          </ElSelect>
          <span v-else>提交于 {{ formatDateTime(current.endTime) }}</span>
          <DictTag
            v-if="current.status !== SurveyAnswerStatusEnum.VALID"
            :type="DICT_TYPE.SURVEY_ANSWER_STATUS"
            :value="current.status"
          />
          <span v-if="audit" class="flex items-center gap-6px">
            审核状态 <ElTag :type="audit.tagType">{{ audit.label }}</ElTag>
          </span>
          <template v-if="detail?.evaluation">
            <span>得分 {{ detail.evaluation.total }}</span>
            <span v-if="detail.evaluation.levelName"> 等级 {{ detail.evaluation.levelName }} </span>
          </template>
        </div>
        <div v-if="detail?.reviewRemark" class="mb-12px whitespace-pre-wrap break-words text-13px">
          审核意见：{{ detail.reviewRemark }}
        </div>
        <div v-if="detail && schema" class="h-[60vh] overflow-auto">
          <SurveyCheckInVoucher
            v-if="detail.checkInCode"
            class="mb-16px"
            :code="detail.checkInCode"
            :check-in-time="detail.checkInTime"
          />
          <SurveyRenderer
            :key="clientAnswerId"
            :model-value="detail.answers"
            mode="readonly"
            :schema="schema"
            :title="survey.title"
            description=""
            :anonymous="false"
            :quotas="[]"
            :server-time="Date.now()"
            :load-area-tree="getAreaTree"
          />
        </div>
      </template>
    </div>
  </Dialog>
</template>
