<!-- 公开填写页，免登录 -->
<script lang="ts" setup>
import type { SurveyShareGateReqVO, SurveyShareRespVO } from '@/api/survey/share'
import type { SurveyAnswers, SurveySubmitRespVO } from '@/api/survey/types'

import {
  deleteSurveyShareDraft,
  getShareAreaTree,
  getSurveyShare,
  getSurveyShareForm,
  getSurveyShareQuota,
  saveSurveyShareDraft,
  sendSurveyShareSmsCode,
  submitSurveyShare,
  uploadSurveyShareFile
} from '@/api/survey/share'
import { getErrorCode, getErrorMessage } from '@/config/axios/error'
import {
  SurveyAccessModeEnum,
  SurveyShareErrorCodeEnum,
  SurveyCollectStateEnum,
  SurveyShareParamEnum
} from '@/utils/constants'
import {
  SurveyCountdownBar,
  SurveyPageShell,
  SurveyPanel,
  SurveyRestoredTip,
  SurveySubmitResult,
  useFill
} from '@/views/survey/components/form'
import { SurveyRenderer } from '@/views/survey/components/widgets'
import { getDeviceId, getDraftKey, removeDraft } from '@/views/survey/utils'

import Captcha from './modules/captcha.vue'
import GateForm from './modules/gate-form.vue'

defineOptions({ name: 'SurveyShare' })

type Stage = 'closed' | 'failed' | 'fill' | 'gate' | 'loading' | 'result'

const TICKET_STATE = 'surveyTicket' // 专属凭证在浏览历史状态中的键
const STATE_TITLES: Record<number, string> = {
  [SurveyCollectStateEnum.NOT_STARTED]: '问卷尚未开始',
  [SurveyCollectStateEnum.PAUSED]: '问卷已暂停收集',
  [SurveyCollectStateEnum.FULL]: '问卷已收满',
  [SurveyCollectStateEnum.ENDED]: '问卷已结束',
  [SurveyCollectStateEnum.NEED_LOGIN]: '请登录后填写',
  [SurveyCollectStateEnum.NOT_IN_PERIOD]: '当前不在可填写时段'
}
const GATE_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.PASSWORD_ERROR,
  SurveyShareErrorCodeEnum.PASSWORD_CHANGED,
  SurveyShareErrorCodeEnum.IDENTITY_INVALID
]
const CLOSED_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.NOT_OPEN,
  SurveyShareErrorCodeEnum.ANSWER_TOTAL_FULL,
  SurveyShareErrorCodeEnum.CHANNEL_DISABLED
]
const QUOTA_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.QUOTA_FULL,
  SurveyShareErrorCodeEnum.BOOKING_SLOT_EXPIRED
]

const route = useRoute()
const router = useRouter()
const message = useMessage()

const code = ref('')
const query = shallowRef<Record<string, string>>({}) // 链接参数，重复的参数取第一个
const channelCode = computed(
  () =>
    query.value[SurveyShareParamEnum.CHANNEL] ||
    query.value[SurveyShareParamEnum.LEGACY_CHANNEL] ||
    undefined
) // 渠道码，随每次请求提交，渠道停用后不能填写

const stage = ref<Stage>('loading')
const info = shallowRef<SurveyShareRespVO>()
const gate = shallowRef<SurveyShareGateReqVO>({ code: '' }) // 换问卷或换身份时更换对象，旧请求据此失效
const gateError = ref('')
const gateLoading = ref(false)
const failure = ref('') // 加载失败的原因
const closed = reactive({
  title: '',
  description: ''
})
const submitting = ref(false)
const savingDraft = ref(false)
const result = shallowRef<SurveySubmitRespVO>()
const rendererKey = ref(0) // 更换版本或重新填写时重建渲染器
const rendererRef = ref<InstanceType<typeof SurveyRenderer>>()
const captchaRef = ref<InstanceType<typeof Captcha>>()

let pendingAnswers: SurveyAnswers = {} // 等待滑块验证后提交的答案
let pendingAutoSubmit = false // 等待滑块验证的是否为答题限时结束后的自动提交
let ticket = '' // 链接自带的专属凭证，无效时清空
let formIdentity = '' // 当前表单所属的身份
let formDraftKey = '' // 当前表单的草稿键

const {
  form,
  answers,
  smsCodes,
  restored,
  restoredSource,
  start,
  replaceForm,
  updateQuotas,
  updateAnswers,
  ...fill
} = useFill()

const pageStyle = computed(() => form.value?.schema.style ?? info.value?.style)

/** 展示不可填写的状态 */
function showClosed(title: string, description: string) {
  closed.title = title
  closed.description = description
  stage.value = 'closed'
}

/** 退回门禁并提示原因；可能更换身份，不等待延迟保存 */
function showGate(text: string) {
  fill.saveDraft()
  // 专属凭证无效时，改为手动填写凭证
  ticket = ''
  gateError.value = text
  stage.value = 'gate'
}

/** 获取填写身份；与服务端一致，忽略首尾空格 */
function getIdentity(data: SurveyShareGateReqVO): string {
  return data.k?.trim() || data.extKey?.trim() || ''
}

/** 加载表单；仅同一身份更换版本时保留已填内容 */
async function loadForm() {
  const currentGate = gate.value
  gateLoading.value = true
  gateError.value = ''
  try {
    const data = await getSurveyShareForm(currentGate)
    if (gate.value !== currentGate) {
      return
    }
    const identity = getIdentity(currentGate)
    if (form.value && identity === formIdentity) {
      replaceForm(data)
    } else {
      formIdentity = identity
      formDraftKey = getDraftKey(`share:${currentGate.code}`, identity)
      start(data, formDraftKey)
    }
    rendererKey.value++
    stage.value = 'fill'
  } catch (error) {
    if (gate.value === currentGate) {
      handleLoadError(error)
    }
  } finally {
    if (gate.value === currentGate) {
      gateLoading.value = false
    }
  }
}

/** 处理问卷或表单加载失败 */
function handleLoadError(error: unknown) {
  const errorCode = getErrorCode(error)
  const text = getErrorMessage(error, '网络异常，请稍后重试')
  if (errorCode !== undefined && CLOSED_ERRORS.includes(errorCode)) {
    showClosed('暂时无法填写', text)
  } else if (
    stage.value === 'gate' ||
    (errorCode !== undefined && GATE_ERRORS.includes(errorCode))
  ) {
    showGate(text)
  } else {
    failure.value = text
    stage.value = 'failed'
  }
}

/** 加载问卷，按状态与门禁决定下一步 */
async function loadSurvey() {
  const currentGate = gate.value
  let data: SurveyShareRespVO
  stage.value = 'loading'
  try {
    data = await getSurveyShare(currentGate.code, currentGate.channelCode, getDeviceId())
  } catch (error) {
    if (gate.value === currentGate) {
      handleLoadError(error)
    }
    return
  }
  if (gate.value !== currentGate) {
    return
  }
  info.value = data
  const { accessMode, message: text, state, surveyId, title } = data
  document.title = title
  if (state === SurveyCollectStateEnum.NEED_LOGIN && surveyId) {
    // 登录守卫会带上目标地址，登录后自动回到员工填写页
    await router.replace({ name: 'SurveyPortalAnswer', query: { id: surveyId } })
    return
  }
  if (state !== SurveyCollectStateEnum.OPEN) {
    showClosed(STATE_TITLES[state] ?? '暂时无法填写', text)
    return
  }
  if (data.deviceLimited) {
    showClosed('暂时无法填写', '当前设备已达到填写次数上限，请稍后再试')
    return
  }
  gate.value = { code: code.value, k: ticket || undefined, channelCode: channelCode.value }
  if (
    accessMode === SurveyAccessModeEnum.PASSWORD ||
    (accessMode === SurveyAccessModeEnum.WHITELIST && !ticket)
  ) {
    stage.value = 'gate'
    return
  }
  await loadForm()
}

/** 提交门禁信息 */
function handleGate(data: Omit<SurveyShareGateReqVO, 'channelCode' | 'code' | 'k'>) {
  gate.value = { code: code.value, channelCode: channelCode.value, ...data }
  loadForm()
}

/** 刷新名额余量；失败时保留现有余量，提交时服务端仍会校验 */
async function refreshQuotas() {
  const currentGate = gate.value
  try {
    const data = await getSurveyShareQuota(currentGate)
    if (gate.value === currentGate) {
      updateQuotas(data)
    }
  } catch (error) {
    console.warn('名额余量刷新失败', error)
  }
}

/** 翻页后刷新名额余量；没有名额配置时不请求 */
async function handlePageChange() {
  if (form.value?.quotas.length) {
    await refreshQuotas()
  }
}

/** 上传文件 */
function handleUpload(questionKey: string, file: File) {
  return uploadSurveyShareFile(gate.value, questionKey, file, form.value?.version)
}

/** 发送短信验证码，返回是否发送成功 */
async function handleSendSmsCode(questionKey: string, mobile: string): Promise<boolean> {
  const currentGate = gate.value
  try {
    return await sendSurveyShareSmsCode({ ...currentGate, questionKey, mobile })
  } catch (error) {
    if (gate.value === currentGate) {
      await handleSubmitError(error)
    }
    return false
  }
}

/** 提交前按设置二次确认，再完成滑块验证 */
async function handleSubmit(data: SurveyAnswers) {
  if (!fill.validateDuration(data) || !(await fill.confirmSubmit())) {
    return
  }
  pendingAnswers = data
  pendingAutoSubmit = false
  if (info.value?.captcha) {
    captchaRef.value?.show()
  } else {
    submit()
  }
}

/** 答题时间到，自动提交已填内容，不要求答完，也不等待二次确认 */
function handleTimeout() {
  fill.closeSubmitConfirm()
  pendingAnswers = rendererRef.value?.getAnswers() ?? answers.value
  pendingAutoSubmit = true
  if (info.value?.captcha) {
    message.warning('答题时间已到，请完成滑块验证后自动提交')
    captchaRef.value?.show()
  } else {
    message.warning('答题时间已到，正在自动提交')
    submit()
  }
}

/** 提交答卷 */
async function submit(captchaVerification?: string) {
  if (submitting.value) {
    return
  }
  const currentGate = gate.value
  const currentDraftKey = formDraftKey
  submitting.value = true
  try {
    const data = await submitSurveyShare({
      ...currentGate,
      ...fill.getSubmitData(pendingAnswers, pendingAutoSubmit),
      captchaVerification,
      deviceId: getDeviceId(),
      ext: query.value[SurveyShareParamEnum.EXT] || undefined
    })
    if (gate.value !== currentGate) {
      // 提交期间已切换问卷，只清除原问卷的草稿
      removeDraft(currentDraftKey)
      return
    }
    result.value = data
    fill.finish()
    stage.value = 'result'
  } catch (error) {
    if (gate.value === currentGate) {
      await handleSubmitError(error)
    }
  } finally {
    if (gate.value === currentGate) {
      submitting.value = false
    }
  }
}

/** 处理提交、暂存或验证码发送失败；已填内容始终保留 */
async function handleSubmitError(error: unknown) {
  const currentGate = gate.value
  const text = getErrorMessage(error, '网络异常，已填内容保留在本页，请稍后重试')
  const errorCode = getErrorCode(error)
  if (errorCode === SurveyShareErrorCodeEnum.VERSION_OUTDATED) {
    message.warning('问卷内容已更新，已填写的答案会保留，请检查后重新提交')
    await loadForm()
  } else if (errorCode !== undefined && QUOTA_ERRORS.includes(errorCode)) {
    message.warning(text)
    await refreshQuotas()
    await nextTick()
    if (gate.value === currentGate) {
      rendererRef.value?.validate()
    }
  } else if (errorCode !== undefined && GATE_ERRORS.includes(errorCode)) {
    showGate(text)
  } else if (errorCode !== undefined && CLOSED_ERRORS.includes(errorCode)) {
    showClosed('暂时无法提交', text)
  } else if (
    errorCode === SurveyShareErrorCodeEnum.CAPTCHA_ERROR &&
    info.value &&
    !info.value.captcha
  ) {
    // 打开问卷后，同一 IP 的提交次数达到了触发条件，需要补做滑块验证
    info.value = { ...info.value, captcha: true }
    message.warning('请完成滑块验证后继续提交')
    await nextTick()
    captchaRef.value?.show()
  } else {
    message.error(text)
  }
}

/** 暂存草稿到云端 */
async function handleSaveDraft(data: SurveyAnswers) {
  const currentGate = gate.value
  savingDraft.value = true
  try {
    await saveSurveyShareDraft({ ...currentGate, ...fill.getDraftData(data) })
    if (gate.value === currentGate) {
      message.success('草稿已暂存到云端，换设备登录可继续填写')
    }
  } catch (error) {
    if (gate.value === currentGate) {
      await handleSubmitError(error)
    }
  } finally {
    if (gate.value === currentGate) {
      savingDraft.value = false
    }
  }
}

/** 重新填写；云端草稿删除失败时保留已填内容，避免下次打开又恢复 */
async function handleRestart() {
  const currentGate = gate.value
  if (form.value?.tempSaveEnabled) {
    try {
      await deleteSurveyShareDraft(currentGate)
    } catch (error) {
      if (gate.value === currentGate) {
        await handleSubmitError(error)
      }
      return
    }
    if (gate.value !== currentGate) {
      return
    }
  }
  fill.restart()
  rendererKey.value++
}

/** 按当前路由重新开始；原问卷的草稿先保存，未完成的请求不再生效 */
async function initialize() {
  fill.clear()
  code.value = String(route.params.code)
  query.value = Object.fromEntries(
    Object.entries(route.query).map(([key, value]) => [
      key,
      String((Array.isArray(value) ? value[0] : value) ?? '')
    ])
  )
  ticket =
    query.value[SurveyShareParamEnum.CREDENTIAL] ||
    String(window.history.state?.[TICKET_STATE] ?? '')
  const currentGate: SurveyShareGateReqVO = { code: code.value, channelCode: channelCode.value }
  gate.value = currentGate
  formIdentity = ''
  formDraftKey = ''
  pendingAnswers = {}
  pendingAutoSubmit = false
  info.value = undefined
  result.value = undefined
  gateError.value = ''
  gateLoading.value = false
  failure.value = ''
  submitting.value = false
  savingDraft.value = false
  stage.value = 'loading'
  // 专属凭证等同身份，移出地址栏，避免随截图或转发泄露；刷新页面时从历史状态读取
  if (query.value[SurveyShareParamEnum.CREDENTIAL]) {
    const { [SurveyShareParamEnum.CREDENTIAL]: _, ...rest } = route.query
    await router.replace({ query: rest, state: { [TICKET_STATE]: ticket } })
    if (gate.value !== currentGate) {
      return
    }
  }
  await loadSurvey()
}

/** 同一路由切换问卷或专属链接时重新开始；凭证移出地址栏时不处理 */
watch(
  [() => route.params.code, () => route.query[SurveyShareParamEnum.CREDENTIAL]],
  ([nextCode, nextTicket]) => {
    if (route.name === 'SurveyShare' && (String(nextCode) !== code.value || nextTicket)) {
      initialize()
    }
  }
)

onMounted(initialize)
</script>

<template>
  <SurveyPageShell :survey-style="pageStyle">
    <div
      v-if="stage === 'loading'"
      class="h-full flex items-center justify-center text-[var(--survey-text-secondary)]"
      role="status"
    >
      问卷加载中
    </div>
    <SurveyPanel
      v-else-if="stage === 'failed'"
      icon="ep:warning-filled"
      title="问卷加载失败"
      :description="failure"
    >
      <ElButton class="mt-24px" type="primary" @click="loadSurvey">重新加载</ElButton>
    </SurveyPanel>
    <SurveyPanel
      v-else-if="stage === 'closed'"
      icon="ep:info-filled"
      :title="closed.title"
      :description="closed.description"
    >
      <div v-if="info" class="mt-16px text-[var(--survey-text-secondary)]">{{ info.title }}</div>
    </SurveyPanel>
    <GateForm
      v-else-if="stage === 'gate' && info"
      :info="info"
      :loading="gateLoading"
      :error="gateError"
      @submit="handleGate"
    />
    <SurveySubmitResult
      v-else-if="stage === 'result' && result"
      :result="result"
      :color="pageStyle?.primaryColor ?? '#1677FF'"
    />
    <template v-else-if="form">
      <SurveyCountdownBar
        v-if="form.answerTimeLimit"
        :limit="form.answerTimeLimit"
        :get-duration="fill.getDuration"
        :busy="submitting || savingDraft"
        @timeout="handleTimeout"
      />
      <SurveyRestoredTip
        v-if="restored"
        :source="restoredSource"
        @close="restoredSource = ''"
        @restart="handleRestart"
      />
      <SurveyRenderer
        ref="rendererRef"
        :key="rendererKey"
        v-model:sms-codes="smsCodes"
        :class="{ 'scroll-mt-40px': form.answerTimeLimit }"
        mode="fill"
        :schema="form.schema"
        :model-value="answers"
        :title="form.title"
        :description="form.description"
        :anonymous="form.anonymous"
        :quotas="form.quotas"
        :server-time="form.serverTime"
        :max-upload-mb="form.maxUploadMb"
        :submitting="submitting"
        :show-save-draft="Boolean(form.tempSaveEnabled)"
        :saving-draft="savingDraft"
        :upload-file="handleUpload"
        :load-area-tree="getShareAreaTree"
        :send-sms-code="handleSendSmsCode"
        :vote-stats="form.voteStats"
        @update:model-value="updateAnswers"
        @page-change="handlePageChange"
        @save-draft="handleSaveDraft"
        @submit="handleSubmit"
      />
    </template>
    <Captcha v-if="info?.captcha" ref="captchaRef" @success="submit" />
  </SurveyPageShell>
</template>
