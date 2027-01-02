<!-- 公开填写页，免登录 -->
<script lang="ts" setup>
import type {
  SurveyShareGateReqVO,
  SurveyShareRespVO,
  SurveyShareSubmitReqVO
} from '@/api/survey/share'
import type { SurveyAnswers, SurveySubmitRespVO } from '@/api/survey/types'

import {
  deleteSurveyShareDraft,
  getShareAreaTree,
  getSurveyShare,
  getSurveyShareForm,
  getSurveyShareQuota,
  getSurveyShareWechatAuthUrl,
  recognizeSurveyShareOcr,
  saveSurveyShareDraft,
  searchSurveyShareOptionList,
  sendSurveyShareSmsCode,
  submitSurveyShare,
  uploadSurveyShareFile,
  verifySurveyShare,
  verifySurveyShareWechat
} from '@/api/survey/share'
import { getErrorCode, getErrorMessage } from '@/config/axios/error'
import { toPlainText } from '@/utils'
import {
  SurveyAccessModeEnum,
  SurveyShareErrorCodeEnum,
  SurveyCollectStateEnum,
  SurveyShareParamEnum
} from '@/utils/constants'
import {
  SurveyCountdownBar,
  SurveyLocaleSwitch,
  SurveyPageShell,
  SurveyPanel,
  SurveyRestoredTip,
  SurveySubmitResult,
  SurveySwitchScreenBar,
  getQueryLocale,
  omitReservedParams,
  useFill
} from '@/views/survey/components/form'
import { SurveyRenderer } from '@/views/survey/components/widgets'
import {
  getDeviceId,
  getDraftKey,
  getSurveyShareUrl,
  getWechatToken,
  isWeChatBrowser,
  removeDraft,
  savePendingWechatAuth,
  setupWechatShare,
  setWechatToken,
  takePendingWechatAuth
} from '@/views/survey/utils'

import Captcha from './modules/captcha.vue'
import GateForm from './modules/gate-form.vue'
import WechatGuide from './modules/wechat-guide.vue'

defineOptions({ name: 'SurveyShare' })

type Stage =
  'closed' | 'failed' | 'fill' | 'gate' | 'loading' | 'result' | 'wechat-failed' | 'wechat-guide'

/** 填写会话 */
interface ShareSession {
  identity: string // 填写身份，没有时为空串
  renewData?: SurveyShareGateReqVO // 访问凭证失效后自动换取新凭证的参数；手动输入过密码或凭证时为空，需要重新输入
  shareToken: string // 访问凭证，只保存在内存中
}

const TICKET_STATE = 'surveyTicket' // 专属凭证在浏览历史状态中的键
const WECHAT_CALLBACK_PARAMS = ['code', 'state'] // 微信授权回调时，追加在链接上的参数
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
  SurveyShareErrorCodeEnum.IDENTITY_INVALID,
  SurveyShareErrorCodeEnum.TOKEN_INVALID
]
const CLOSED_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.NOT_OPEN,
  SurveyShareErrorCodeEnum.ANSWER_TOTAL_FULL,
  SurveyShareErrorCodeEnum.CHANNEL_DISABLED,
  SurveyShareErrorCodeEnum.SURVEY_WECHAT_LIMIT_EXCEEDED
]
const WECHAT_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.SURVEY_WECHAT_ONLY,
  SurveyShareErrorCodeEnum.SURVEY_WECHAT_AUTH_REQUIRED
]
const QUOTA_ERRORS: number[] = [
  SurveyShareErrorCodeEnum.QUOTA_FULL,
  SurveyShareErrorCodeEnum.QUOTA_CROSS_FULL,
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
) // 渠道码，换取凭证时提交，渠道停用后不能填写

const stage = ref<Stage>('loading')
const info = shallowRef<SurveyShareRespVO>()
const session = shallowRef<ShareSession>({ identity: '', shareToken: '' }) // 换问卷或换身份时更换对象，旧请求据此失效
const gateError = ref('')
const gateLoading = ref(false)
const failure = ref('') // 加载失败或微信授权失败的原因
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
let pendingAutoSubmit = false // 等待滑块验证的是否为答题限时结束，或切屏达到上限后的自动提交
let ticket = '' // 链接自带的专属凭证，无效时清空
let wechatToken = '' // 微信授权签发的访问凭证，换取填写凭证时提交
let wechatCallback: undefined | { code: string; state: string } // 微信授权的回调参数，只使用一次
let pendingWechatAuth: ReturnType<typeof takePendingWechatAuth> // 本次回调对应的授权
let formIdentity = '' // 当前表单所属的身份
let formDraftKey = '' // 当前表单的草稿键

const {
  form,
  locale,
  locales,
  localized,
  requestedLocale,
  t,
  answers,
  smsCodes,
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

const pageStyle = computed(() => form.value?.schema.style ?? info.value?.style)

/** 获取当前问卷的链接，不含微信授权的回调参数 */
function getShareUrl(credential?: string): string {
  const params = { ...query.value }
  for (const key of [SurveyShareParamEnum.CREDENTIAL, ...WECHAT_CALLBACK_PARAMS]) {
    delete params[key]
  }
  if (credential) {
    params[SurveyShareParamEnum.CREDENTIAL] = credential
  }
  return getSurveyShareUrl(router, code.value, params)
}

/** 展示不可填写的状态 */
function showClosed(title: string, description: string) {
  closed.title = title
  closed.description = description
  stage.value = 'closed'
}

/** 判断是否需要手动输入密码或凭证；有专属凭证时无需输入 */
function isGateRequired(): boolean {
  const accessMode = info.value?.accessMode
  return (
    accessMode === SurveyAccessModeEnum.PASSWORD ||
    (accessMode === SurveyAccessModeEnum.WHITELIST && !ticket)
  )
}

/** 退回门禁并提示原因；可能更换身份，不等待延迟保存 */
function showGate(text: string) {
  fill.saveDraft()
  // 专属凭证无效时，改为手动填写凭证
  ticket = ''
  gateError.value = text
  if (stage.value !== 'fill' && isGateRequired()) {
    stage.value = 'gate'
    return
  }
  // 填写期间访问方式可能已变更，按最新设置重新打开，已填内容保留
  loadSurvey()
}

/** 判断是否需要退回门禁；无需输入的凭证已自动换取过，仍然失效时不再重试 */
function isGateError(error: unknown): boolean {
  const errorCode = getErrorCode(error)
  if (errorCode === SurveyShareErrorCodeEnum.TOKEN_INVALID && session.value.renewData) {
    return false
  }
  return errorCode !== undefined && GATE_ERRORS.includes(errorCode)
}

/** 获取填写身份；与服务端一致，忽略首尾空格 */
function getIdentity(data: Pick<SurveyShareGateReqVO, 'extKey' | 'k'>): string {
  return data.k?.trim() || data.extKey?.trim() || ''
}

/** 携带访问凭证请求；无需输入的凭证失效时，自动换取新凭证后重试一次 */
async function requestByToken<T>(handler: (shareToken: string) => Promise<T>): Promise<T> {
  const currentSession = session.value
  try {
    return await handler(currentSession.shareToken)
  } catch (error) {
    if (
      !currentSession.renewData ||
      getErrorCode(error) !== SurveyShareErrorCodeEnum.TOKEN_INVALID
    ) {
      throw error
    }
    const { shareToken } = await verifySurveyShare(currentSession.renewData, wechatToken)
    currentSession.shareToken = shareToken
    return await handler(shareToken)
  }
}

/** 换取访问凭证后加载表单；密码只随本次请求发送，不保留 */
async function verify(data: Pick<SurveyShareGateReqVO, 'extKey' | 'k' | 'password'>) {
  const gate: SurveyShareGateReqVO = { code: code.value, channelCode: channelCode.value, ...data }
  const currentSession: ShareSession = {
    identity: getIdentity(data),
    renewData: isGateRequired() ? undefined : gate,
    shareToken: ''
  }
  session.value = currentSession
  gateLoading.value = true
  gateError.value = ''
  try {
    const { shareToken } = await verifySurveyShare(gate, wechatToken)
    currentSession.shareToken = shareToken
  } catch (error) {
    if (session.value === currentSession) {
      gateLoading.value = false
      handleLoadError(error)
    }
    return
  }
  if (session.value === currentSession) {
    await loadForm()
  }
}

/** 加载表单；仅同一身份更换版本时保留已填内容 */
async function loadForm() {
  const currentSession = session.value
  gateLoading.value = true
  gateError.value = ''
  try {
    const data = await requestByToken((shareToken) => getSurveyShareForm(shareToken, getDeviceId()))
    if (session.value !== currentSession) {
      return
    }
    const { identity } = currentSession
    if (form.value && identity === formIdentity) {
      replaceForm(data)
    } else {
      formIdentity = identity
      formDraftKey = getDraftKey(`share:${code.value}`, identity)
      start(data, formDraftKey, query.value)
    }
    rendererKey.value++
    stage.value = 'fill'
  } catch (error) {
    if (session.value === currentSession) {
      handleLoadError(error)
    }
  } finally {
    if (session.value === currentSession) {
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
  } else if (isWechatError(error)) {
    handleWechatError(error)
  } else if (stage.value === 'gate' || isGateError(error)) {
    showGate(text)
  } else {
    failure.value = text
    stage.value = 'failed'
  }
}

/** 判断是否需要在微信内打开，或重新完成微信授权 */
function isWechatError(error: unknown): boolean {
  const errorCode = getErrorCode(error)
  return errorCode !== undefined && WECHAT_ERRORS.includes(errorCode)
}

/** 处理微信环境或微信授权不满足要求，已填内容保留在本地草稿 */
function handleWechatError(error: unknown) {
  fill.saveDraft()
  if (getErrorCode(error) === SurveyShareErrorCodeEnum.SURVEY_WECHAT_ONLY) {
    stage.value = 'wechat-guide'
    return
  }
  wechatToken = ''
  setWechatToken(code.value, '')
  showWechatFailed(getErrorMessage(error, '请先完成微信授权'))
}

/** 展示微信授权失败；只能手动重新授权，避免循环跳转 */
function showWechatFailed(text: string) {
  failure.value = text
  stage.value = 'wechat-failed'
}

/** 跳转到微信授权页 */
async function redirectToWechatAuth() {
  const currentSession = session.value
  stage.value = 'loading'
  try {
    const redirectUri = getShareUrl()
    const authUrl = await getSurveyShareWechatAuthUrl(code.value, redirectUri)
    if (session.value !== currentSession) {
      return
    }
    const state = new URL(authUrl).searchParams.get('state') ?? ''
    savePendingWechatAuth(code.value, { redirectUri, state, ticket })
    window.location.replace(authUrl)
  } catch (error) {
    if (session.value === currentSession) {
      showWechatFailed(getErrorMessage(error, '网络异常，请稍后重试'))
    }
  }
}

/** 使用微信授权的回调参数换取微信身份，返回是否成功 */
async function verifyWechatCallback(callback: { code: string; state: string }): Promise<boolean> {
  const currentSession = session.value
  // 授权结果不是由当前页面发起时不能使用，否则会以他人的微信身份填写
  if (!callback.code || !callback.state || pendingWechatAuth?.state !== callback.state) {
    showWechatFailed('微信授权已失效，请重新授权')
    return false
  }
  try {
    const { shareToken } = await verifySurveyShareWechat({
      code: code.value,
      channelCode: channelCode.value,
      wechatCode: callback.code,
      wechatState: callback.state,
      redirectUri: pendingWechatAuth.redirectUri
    })
    if (session.value !== currentSession) {
      return false
    }
    wechatToken = shareToken
    setWechatToken(code.value, shareToken)
    return true
  } catch (error) {
    if (session.value === currentSession) {
      showWechatFailed(getErrorMessage(error, '网络异常，请重新授权'))
    }
    return false
  }
}

/** 完成微信授权，返回是否可以继续填写；没有授权过时跳转到微信授权页 */
async function authorizeWechat(): Promise<boolean> {
  const callback = wechatCallback
  wechatCallback = undefined
  if (wechatToken) {
    return true
  }
  if (callback) {
    return await verifyWechatCallback(callback)
  }
  await redirectToWechatAuth()
  return false
}

/** 加载问卷，按状态与门禁决定下一步 */
async function loadSurvey() {
  const currentSession = session.value
  let data: SurveyShareRespVO
  stage.value = 'loading'
  try {
    data = await getSurveyShare(code.value, channelCode.value, getDeviceId())
  } catch (error) {
    if (session.value === currentSession) {
      handleLoadError(error)
    }
    return
  }
  if (session.value !== currentSession) {
    return
  }
  info.value = data
  const { message: text, state, surveyId, title } = data
  document.title = title
  if (state === SurveyCollectStateEnum.NEED_LOGIN && surveyId) {
    // 登录守卫会带上目标地址，登录后自动回到员工填写页；保留语言与用于预填的参数
    await router.replace({
      name: 'SurveyPortalAnswer',
      query: {
        ...omitReservedParams(query.value),
        [SurveyShareParamEnum.LANG]: query.value[SurveyShareParamEnum.LANG],
        id: surveyId
      }
    })
    return
  }
  if (state !== SurveyCollectStateEnum.OPEN) {
    showClosed(STATE_TITLES[state] ?? '暂时无法填写', text)
    return
  }
  if ((data.wechatOnly || data.wechatAuthEnabled) && !isWeChatBrowser()) {
    stage.value = 'wechat-guide'
    return
  }
  if (data.deviceLimited) {
    showClosed('暂时无法填写', '当前设备已达到填写次数上限，请稍后再试')
    return
  }
  if (data.wechatAuthEnabled && !(await authorizeWechat())) {
    return
  }
  // 分享卡片不影响填写，不等待设置完成
  setupWechatShare(code.value, {
    title: data.wechatShareTitle || title,
    desc: data.wechatShareDesc || toPlainText(data.description ?? ''),
    image: data.wechatShareImage,
    link: getShareUrl()
  })
  if (isGateRequired()) {
    stage.value = 'gate'
    return
  }
  // 没有门禁或自带专属凭证时，直接换取访问凭证
  await verify({ k: ticket || undefined })
}

/** 刷新名额余量；失败时保留现有余量，提交时服务端仍会校验 */
async function refreshQuotas() {
  const currentSession = session.value
  try {
    const data = await requestByToken(getSurveyShareQuota)
    if (session.value === currentSession) {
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

/** 上传文件；访问凭证失效时退回门禁，其它失败由上传组件提示 */
function handleUpload(questionKey: string, file: File) {
  return requestFile((shareToken) =>
    uploadSurveyShareFile(shareToken, questionKey, file, form.value?.version)
  )
}

/** 识别图片 */
function handleRecognizeOcr(questionKey: string, file: File) {
  return requestFile((shareToken) =>
    recognizeSurveyShareOcr(code.value, questionKey, file, shareToken, form.value?.version)
  )
}

/** 提交填写者选择的文件；不再满足访问条件时回到访问校验，失败原因由题目展示 */
async function requestFile<T>(handler: (shareToken: string) => Promise<T>): Promise<T> {
  const currentSession = session.value
  try {
    return await requestByToken(handler)
  } catch (error) {
    if (session.value === currentSession && stage.value === 'fill' && isGateError(error)) {
      showGate(getErrorMessage(error, ''))
    }
    throw error
  }
}

/** 搜索外部选项，并入当前问卷 */
async function handleSearchOptions(questionKey: string, keyword: string) {
  const currentSession = session.value
  const params = { version: form.value?.version, questionKey, keyword }
  const options = await requestByToken((shareToken) =>
    searchSurveyShareOptionList(shareToken, params)
  )
  if (session.value === currentSession && form.value?.version === params.version) {
    mergeOptions(questionKey, options)
  }
}

/** 发送短信验证码，返回是否发送成功 */
async function handleSendSmsCode(questionKey: string, mobile: string): Promise<boolean> {
  const currentSession = session.value
  try {
    return await requestByToken((shareToken) =>
      sendSurveyShareSmsCode(shareToken, { questionKey, mobile })
    )
  } catch (error) {
    if (session.value === currentSession) {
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

/** 答题时间到，或切屏达到上限时，自动提交已填内容；不要求答完，也不等待二次确认 */
function handleAutoSubmit(reason: string) {
  fill.closeSubmitConfirm()
  pendingAnswers = rendererRef.value?.getAnswers() ?? answers.value
  pendingAutoSubmit = true
  if (info.value?.captcha) {
    message.warning(t('autoSubmitCaptcha', { reason }))
    captchaRef.value?.show()
  } else {
    message.warning(t('autoSubmitting', { reason }))
    submit()
  }
}

/** 提交答卷 */
async function submit(captchaVerification?: string) {
  if (submitting.value) {
    return
  }
  const currentSession = session.value
  const currentDraftKey = formDraftKey
  submitting.value = true
  try {
    const submitData: SurveyShareSubmitReqVO = {
      ...fill.getSubmitData(pendingAnswers, pendingAutoSubmit),
      captchaVerification,
      channelCode: channelCode.value,
      deviceId: getDeviceId(),
      ext: query.value[SurveyShareParamEnum.EXT] || undefined
    }
    const data = await requestByToken((shareToken) => submitSurveyShare(shareToken, submitData))
    if (session.value !== currentSession) {
      // 提交期间已切换问卷，只清除原问卷的草稿
      removeDraft(currentDraftKey)
      return
    }
    result.value = data
    fill.finish()
    stage.value = 'result'
  } catch (error) {
    if (session.value === currentSession) {
      await handleSubmitError(error)
    }
  } finally {
    if (session.value === currentSession) {
      submitting.value = false
    }
  }
}

/** 处理提交、暂存或验证码发送失败；已填内容始终保留 */
async function handleSubmitError(error: unknown) {
  const currentSession = session.value
  const text = getErrorMessage(error, t('submitFailed'))
  const errorCode = getErrorCode(error)
  if (errorCode === SurveyShareErrorCodeEnum.VERSION_OUTDATED) {
    message.warning(t('versionUpdated'))
    await loadForm()
  } else if (errorCode === SurveyShareErrorCodeEnum.ANSWER_RANDOM_DRAW_INVALID) {
    message.warning(t('drawUpdated'))
    await loadForm()
  } else if (errorCode !== undefined && QUOTA_ERRORS.includes(errorCode)) {
    message.warning(text)
    await refreshQuotas()
    await nextTick()
    if (session.value === currentSession) {
      rendererRef.value?.validate()
    }
  } else if (isWechatError(error)) {
    handleWechatError(error)
  } else if (isGateError(error)) {
    showGate(text)
  } else if (errorCode !== undefined && CLOSED_ERRORS.includes(errorCode)) {
    showClosed(t('submitUnavailable'), text)
  } else if (
    errorCode === SurveyShareErrorCodeEnum.CAPTCHA_ERROR &&
    info.value &&
    !info.value.captcha
  ) {
    // 打开问卷后，同一 IP 的提交次数达到了触发条件，需要补做滑块验证
    info.value = { ...info.value, captcha: true }
    message.warning(t('captchaRequired'))
    await nextTick()
    captchaRef.value?.show()
  } else {
    message.error(text)
  }
}

/** 暂存草稿到云端 */
async function handleSaveDraft(data: SurveyAnswers) {
  const currentSession = session.value
  savingDraft.value = true
  try {
    const draftData = fill.getDraftData(data)
    await requestByToken((shareToken) => saveSurveyShareDraft(shareToken, draftData))
    if (session.value === currentSession) {
      message.success(t('draftSaved'))
    }
  } catch (error) {
    if (session.value === currentSession) {
      await handleSubmitError(error)
    }
  } finally {
    if (session.value === currentSession) {
      savingDraft.value = false
    }
  }
}

/** 重新填写；云端草稿删除失败时保留已填内容，避免下次打开又恢复 */
async function handleRestart() {
  const currentSession = session.value
  if (form.value?.tempSaveEnabled) {
    try {
      await requestByToken(deleteSurveyShareDraft)
    } catch (error) {
      if (session.value === currentSession) {
        await handleSubmitError(error)
      }
      return
    }
    if (session.value !== currentSession) {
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
  requestedLocale.value = getQueryLocale(route.query)
  const { code: wechatCode, state: wechatState } = query.value
  wechatCallback =
    wechatCode || wechatState ? { code: wechatCode ?? '', state: wechatState ?? '' } : undefined
  pendingWechatAuth = wechatCallback ? takePendingWechatAuth(code.value) : undefined
  wechatToken = getWechatToken(code.value)
  ticket =
    query.value[SurveyShareParamEnum.CREDENTIAL] ||
    String(window.history.state?.[TICKET_STATE] ?? '') ||
    (pendingWechatAuth?.ticket ?? '')
  const currentSession: ShareSession = { identity: '', shareToken: '' }
  session.value = currentSession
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
  // 专属凭证等同身份，移出地址栏，避免随截图或转发泄露；刷新页面时从历史状态读取。微信授权的回调参数只能使用一次，同样移出
  if (query.value[SurveyShareParamEnum.CREDENTIAL] || wechatCallback) {
    const rest = { ...route.query }
    for (const key of [SurveyShareParamEnum.CREDENTIAL, ...WECHAT_CALLBACK_PARAMS]) {
      delete rest[key]
    }
    await router.replace({ query: rest, state: { [TICKET_STATE]: ticket } })
    if (session.value !== currentSession) {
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

/** 页面标题跟随问卷语言 */
watch(localized, (value) => {
  if (value) {
    document.title = value.title
  }
})

onMounted(initialize)
</script>

<template>
  <SurveyPageShell :survey-style="pageStyle">
    <div
      v-if="stage === 'loading'"
      class="h-full flex items-center justify-center text-[var(--survey-text-secondary)]"
      role="status"
    >
      {{ t('surveyLoading') }}
    </div>
    <SurveyPanel
      v-else-if="stage === 'failed'"
      icon="ep:warning-filled"
      :title="t('surveyLoadFailed')"
      :description="failure"
    >
      <ElButton class="mt-24px" type="primary" @click="loadSurvey">{{ t('reload') }}</ElButton>
    </SurveyPanel>
    <WechatGuide
      v-else-if="stage === 'wechat-guide'"
      :title="info?.title"
      :url="getShareUrl(ticket)"
    />
    <SurveyPanel
      v-else-if="stage === 'wechat-failed'"
      icon="ep:warning-filled"
      title="微信授权失败"
      :description="failure"
    >
      <ElButton class="mt-24px" type="primary" @click="redirectToWechatAuth">重新授权</ElButton>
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
      @submit="verify"
    />
    <SurveySubmitResult
      v-else-if="stage === 'result' && result"
      :result="result"
      :color="pageStyle?.primaryColor ?? '#1677FF'"
    />
    <template v-else-if="form && localized">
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
        :load-area-tree="getShareAreaTree"
        :search-options="handleSearchOptions"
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
