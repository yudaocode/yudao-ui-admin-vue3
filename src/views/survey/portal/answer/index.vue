<!-- 员工填写问卷 -->
<script lang="ts" setup>
import type { SurveyAnswers, SurveySubmitRespVO } from '@/api/survey/types'

import {
  deletePortalAnswerDraft,
  getPortalAnswerDeptSimpleList,
  getPortalAnswerForm,
  getPortalAnswerQuota,
  getPortalAnswerUserSimpleList,
  recognizeSurveyPortalOcr,
  savePortalAnswerDraft,
  searchPortalAnswerOptionList,
  sendPortalAnswerSmsCode,
  submitPortalAnswer,
  uploadPortalAnswerFile
} from '@/api/survey/portal/answer'
import { getAreaTree } from '@/api/system/area'
import { getErrorCode, getErrorMessage } from '@/config/axios/error'
import { useUserStore } from '@/store/modules/user'
import { parseId } from '@/utils'
import { SurveyShareErrorCodeEnum } from '@/utils/constants'
import {
  SurveyCountdownBar,
  SurveyLocaleSwitch,
  SurveyPageShell,
  SurveyRestoredTip,
  SurveySubmitResult,
  SurveySwitchScreenBar,
  confirmByText,
  getQueryLocale,
  useFill
} from '@/views/survey/components/form'
import { SurveyRenderer } from '@/views/survey/components/widgets'
import { getDraftKey } from '@/views/survey/utils'

defineOptions({ name: 'SurveyPortalAnswer' })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const userStore = useUserStore()

const id = parseId(route.query.id)

const loading = ref(true)
const submitting = ref(false)
const savingDraft = ref(false)
const result = shallowRef<SurveySubmitRespVO>()
const rendererKey = ref(0) // 更换版本或重新填写时重建渲染器
const rendererRef = ref<InstanceType<typeof SurveyRenderer>>()

const {
  form,
  locale,
  locales,
  localized,
  requestedLocale,
  t,
  answers,
  smsCodes,
  dirty,
  restored,
  restoredSource,
  switchScreenCount,
  start,
  replaceForm,
  updateQuotas,
  mergeOptions,
  updateAnswers,
  ...fill
} = useFill()

requestedLocale.value = getQueryLocale(route.query)

/** 加载表单 */
async function loadForm() {
  if (id === undefined) {
    loading.value = false
    return
  }
  loading.value = true
  try {
    start(
      await getPortalAnswerForm(id),
      getDraftKey(`my:${userStore.getUser.id}:${id}`),
      route.query
    )
  } finally {
    loading.value = false
  }
}

/** 上传文件 */
function handleUpload(questionKey: string, file: File) {
  return uploadPortalAnswerFile(id!, questionKey, file, form.value?.version)
}

/** 识别图片 */
function handleRecognizeOcr(questionKey: string, file: File) {
  return recognizeSurveyPortalOcr(id!, questionKey, file, form.value?.version)
}

/** 搜索外部选项，并入当前问卷 */
async function handleSearchOptions(questionKey: string, keyword: string) {
  const version = form.value?.version
  const options = await searchPortalAnswerOptionList({
    surveyId: id!,
    version,
    questionKey,
    keyword
  })
  if (form.value?.version === version) {
    mergeOptions(questionKey, options)
  }
}

/** 发送短信验证码，返回是否发送成功 */
async function handleSendSmsCode(questionKey: string, mobile: string): Promise<boolean> {
  try {
    return await sendPortalAnswerSmsCode({ surveyId: id!, questionKey, mobile })
  } catch {
    // 失败原因已由请求层提示
    return false
  }
}

/** 重新获取表单，已填答案按题目保留 */
async function reloadForm(text: string) {
  replaceForm(await getPortalAnswerForm(id!))
  rendererKey.value++
  message.warning(text)
}

/** 处理提交失败；已填内容始终保留 */
async function handleSubmitError(error: unknown) {
  const isDrawInvalid = getErrorCode(error) === SurveyShareErrorCodeEnum.ANSWER_RANDOM_DRAW_INVALID
  if (!isDrawInvalid) {
    message.error(getErrorMessage(error, t('submitFailed')))
  }
  try {
    await (isDrawInvalid ? reloadForm(t('drawUpdated')) : refreshForm())
  } catch (refreshError) {
    // 失败原因已由请求层提示
    console.warn('表单刷新失败', refreshError)
  }
}

/** 提交失败可能是名额变化或问卷已更新：版本未变时只刷新名额，否则重新获取表单 */
async function refreshForm() {
  const data = await getPortalAnswerQuota(id!)
  if (data.version === form.value?.version) {
    updateQuotas(data)
    await nextTick()
    rendererRef.value?.validate()
    return
  }
  await reloadForm(t('versionUpdated'))
}

/** 提交前校验最短答题时长，并按设置二次确认 */
async function handleSubmit(data: SurveyAnswers) {
  if (!fill.validateDuration(data) || !(await fill.confirmSubmit())) {
    return
  }
  await submit(data)
}

/** 答题时间到，或切屏达到上限时，自动提交已填内容；不要求答完，也不等待二次确认 */
async function handleAutoSubmit(reason: string) {
  fill.closeSubmitConfirm()
  message.warning(t('autoSubmitting', { reason }))
  await submit(rendererRef.value?.getAnswers() ?? answers.value, true)
}

/** 提交答卷 */
async function submit(data: SurveyAnswers, autoSubmit = false) {
  if (submitting.value) {
    return
  }
  submitting.value = true
  try {
    result.value = await submitPortalAnswer({
      surveyId: id!,
      ...fill.getSubmitData(data, autoSubmit)
    })
    fill.finish()
  } catch (error) {
    await handleSubmitError(error)
  } finally {
    submitting.value = false
  }
}

/** 暂存草稿到云端 */
async function handleSaveDraft(data: SurveyAnswers) {
  savingDraft.value = true
  try {
    await savePortalAnswerDraft({ surveyId: id!, ...fill.getDraftData(data) })
    message.success(t('draftSaved'))
  } finally {
    savingDraft.value = false
  }
}

/** 重新填写；云端草稿删除失败时保留已填内容，避免下次打开又恢复 */
async function handleRestart() {
  if (form.value?.tempSaveEnabled) {
    await deletePortalAnswerDraft(id!)
  }
  fill.restart()
  rendererKey.value++
}

/** 返回我的问卷 */
function handleBack() {
  router.push({ name: 'SurveyPortalSurvey' })
}

/** 离开前提醒；草稿不含手机号等敏感内容，这部分需要重新填写 */
onBeforeRouteLeave(async () => {
  if (!dirty.value) {
    return true
  }
  try {
    await confirmByText(t, t('leaveConfirm'))
    return true
  } catch {
    return false
  }
})

onMounted(loadForm)
</script>

<template>
  <div v-loading="loading" class="survey-fill">
    <SurveyPageShell v-if="result" embedded :survey-style="form?.schema.style">
      <SurveySubmitResult :result="result" :color="form?.schema.style.primaryColor ?? '#1677FF'">
        <ElButton class="mt-24px" @click="handleBack">{{ t('backToMySurveys') }}</ElButton>
      </SurveySubmitResult>
    </SurveyPageShell>
    <SurveyPageShell v-else-if="form && localized" embedded :survey-style="form.schema.style">
      <SurveyCountdownBar
        v-if="form.answerTimeLimit"
        :limit="form.answerTimeLimit"
        :get-duration="fill.getDuration"
        :busy="submitting || savingDraft"
        @timeout="handleAutoSubmit(t('timeUp'))"
      />
      <SurveySwitchScreenBar
        v-if="form.switchScreenMonitorEnabled"
        :count="switchScreenCount"
        :limit="form.maxSwitchScreenCount"
        :busy="submitting || savingDraft"
        @exceed="handleAutoSubmit(t('switchScreenReached'))"
        @leave="fill.increaseSwitchScreenCount()"
      />
      <SurveyRestoredTip
        v-if="restored"
        :source="restoredSource"
        @close="restoredSource = ''"
        @restart="handleRestart"
      />
      <SurveyLocaleSwitch v-model="locale" :locales="locales" />
      <SurveyRenderer
        ref="rendererRef"
        :key="rendererKey"
        v-model:sms-codes="smsCodes"
        :class="{ 'scroll-mt-40px [--survey-sticky-top:41px]': form.answerTimeLimit }"
        mode="fill"
        :schema="localized.schema"
        :drawn-question-keys="form.drawnQuestionKeys"
        :model-value="answers"
        :title="localized.title"
        :description="localized.description"
        :anonymous="form.anonymous"
        :quotas="form.quotas"
        :server-time="form.serverTime"
        :max-upload-mb="form.maxUploadMb"
        :submitting="submitting"
        :show-save-draft="Boolean(form.tempSaveEnabled)"
        :saving-draft="savingDraft"
        :upload-file="handleUpload"
        :ocr-enabled="form.ocrEnabled"
        :recognize-ocr="handleRecognizeOcr"
        :load-area-tree="getAreaTree"
        :load-user-list="getPortalAnswerUserSimpleList"
        :load-dept-list="getPortalAnswerDeptSimpleList"
        :search-options="handleSearchOptions"
        :send-sms-code="handleSendSmsCode"
        :vote-stats="form.voteStats"
        @update:model-value="updateAnswers"
        @save-draft="handleSaveDraft"
        @submit="handleSubmit"
      />
    </SurveyPageShell>
    <ElResult v-else-if="!loading" icon="warning" title="问卷暂时无法填写">
      <template #extra>
        <ElButton v-if="id !== undefined" type="primary" @click="loadForm">重新加载</ElButton>
        <ElButton @click="handleBack">返回我的问卷</ElButton>
      </template>
    </ElResult>
  </div>
</template>

<style lang="scss" scoped>
// 高度为视口减去顶栏、标签栏与内容区上下留白，页面内部自行滚动
.survey-fill {
  height: calc(
    100vh - var(--top-tool-height) - var(--tags-view-height) - var(--app-content-padding) * 2
  );
  min-height: 400px;
}
</style>
