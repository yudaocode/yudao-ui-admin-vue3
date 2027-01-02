import type { SurveySettingCollectVO, SurveySettingRespVO } from '@/api/survey/survey'

import {
  SurveyAccessModeEnum,
  SurveyIpLimitPeriodEnum,
  SurveyResultTypeEnum,
  SurveyRespondentScopeEnum
} from '@/utils/constants'

export const MAX_LIMIT_COUNT = 1000 // 每人次数、IP 次数、设备次数、微信号次数与滑块验证触发次数的上限
export const MAX_ANSWER_TIME_LIMIT = 1440 // 答题限时的上限，单位分钟
export const MAX_MIN_ANSWER_DURATION = 3600 // 最短答题时长的上限，单位秒
export const MAX_SWITCH_SCREEN_COUNT = 99 // 切屏上限的最大值
export const MAX_RESULT_MESSAGE_LENGTH = 5000 // 提交成功提示的最大长度，含排版标签
export const MAX_NOTIFY_EMAIL_COUNT = 20 // 额外通知邮箱的数量上限
export const MAX_WECHAT_SHARE_TITLE_LENGTH = 100 // 微信分享标题的最大长度
export const MAX_WECHAT_SHARE_DESC_LENGTH = 200 // 微信分享描述的最大长度

/** 收集设置表单中，随填写身份与结果页联动的字段 */
export interface SurveyCollectLinkageForm {
  accessMode: number // 访问模式，参见 SurveyAccessModeEnum 枚举
  respondentScope: number | null // 内部投放范围，参见 SurveyRespondentScopeEnum 枚举；非内部员工模式为空
  perRespondentLimit: number | null // 每人限填次数，空表示不限
  collect: Pick<
    SurveySettingCollectVO,
    | 'captchaAfterCount'
    | 'deviceLimitCount'
    | 'deviceLimitPeriod'
    | 'fillLastAnswer'
    | 'ipLimitCount'
    | 'ipLimitPeriod'
    | 'resultType'
    | 'tempSaveEnabled'
    | 'wechatAuthEnabled'
    | 'wechatLimitCount'
    | 'wechatLimitPeriod'
    | 'wechatOnly'
  > // 收集设置
}

/** 由问卷设置构造收集设置表单，补齐旧问卷没有的字段；Word 套打模板在答卷列表中配置，不随表单提交 */
export function buildCollectForm(data: SurveySettingRespVO) {
  const {
    hasPassword: _hasPassword,
    wordPrintTemplateName: _templateName,
    wordPrintTemplateUrl: _templateUrl,
    ...collect
  } = data.collect
  return {
    accessMode: data.accessMode,
    respondentScope: data.respondentScope,
    perRespondentLimit: data.perRespondentLimit,
    startTime: data.startTime,
    endTime: data.endTime,
    maxAnswerCount: data.maxAnswerCount || null, // 0 表示不限，展示为空
    collect: {
      ...collect,
      deviceLimitPeriod: collect.deviceLimitPeriod ?? null,
      deviceLimitCount: collect.deviceLimitCount ?? null,
      captchaEnabled: Boolean(collect.captchaEnabled),
      captchaAfterCount: collect.captchaAfterCount ?? null,
      submitConfirmEnabled: Boolean(collect.submitConfirmEnabled),
      submitConfirmMessage: collect.submitConfirmMessage ?? '',
      resultMessage: collect.resultMessage ?? '',
      resultImageUrl: collect.resultImageUrl ?? '',
      redirectWithAnswerId: Boolean(collect.redirectWithAnswerId) && !data.anonymous,
      ownerMailEnabled: Boolean(collect.ownerMailEnabled),
      notifyEmails: collect.notifyEmails ?? [],
      tempSaveEnabled: Boolean(collect.tempSaveEnabled),
      fillLastAnswer: Boolean(collect.fillLastAnswer) && !data.anonymous,
      auditEnabled: Boolean(collect.auditEnabled),
      checkInEnabled: Boolean(collect.checkInEnabled) && !data.anonymous,
      switchScreenMonitorEnabled: Boolean(collect.switchScreenMonitorEnabled),
      maxSwitchScreenCount: collect.maxSwitchScreenCount ?? null,
      allowedWeekdays: collect.allowedWeekdays ?? [], // 空表示每天，多选框组需要数组
      wechatOnly: collect.wechatOnly ?? false,
      wechatAuthEnabled: collect.wechatAuthEnabled ?? false,
      wechatLimitPeriod: collect.wechatLimitPeriod ?? null,
      wechatLimitCount: collect.wechatLimitCount ?? null,
      wechatShareTitle: collect.wechatShareTitle ?? '',
      wechatShareDesc: collect.wechatShareDesc ?? '',
      wechatShareImage: collect.wechatShareImage ?? '',
      password: ''
    }
  }
}

/** 访问模式能否识别填写者 */
export function isIdentifiedAccessMode(accessMode: number) {
  return accessMode !== SurveyAccessModeEnum.PUBLIC && accessMode !== SurveyAccessModeEnum.PASSWORD
}

/** 能否暂存与回填：需要识别填写者，公开与密码访问须开启微信授权 */
export function isDraftSupported({
  accessMode,
  collect
}: {
  accessMode: number
  collect: Pick<SurveySettingCollectVO, 'wechatAuthEnabled'>
}) {
  return isIdentifiedAccessMode(accessMode) || Boolean(collect.wechatAuthEnabled)
}

/** 无法识别填写者时，关闭暂存与回填 */
function clearUnsupportedDraft(form: SurveyCollectLinkageForm) {
  if (!isDraftSupported(form)) {
    form.collect.tempSaveEnabled = false
    form.collect.fillLastAnswer = false
  }
}

/** 开启或关闭 IP 限制，开启时默认同一 IP 每天 1 次 */
export function applyIpLimit(
  collect: Pick<SurveySettingCollectVO, 'ipLimitCount' | 'ipLimitPeriod'>,
  enabled: boolean
) {
  collect.ipLimitPeriod = enabled ? SurveyIpLimitPeriodEnum.DAY : null
  collect.ipLimitCount = enabled ? 1 : null
}

/** 开启或关闭设备限制，开启时默认同一设备每天 1 次 */
export function applyDeviceLimit(
  collect: Pick<SurveySettingCollectVO, 'deviceLimitCount' | 'deviceLimitPeriod'>,
  enabled: boolean
) {
  collect.deviceLimitPeriod = enabled ? SurveyIpLimitPeriodEnum.DAY : null
  collect.deviceLimitCount = enabled ? 1 : null
}

/** 开启或关闭微信号限制，开启时默认同一微信号每天 1 次 */
export function applyWechatLimit(
  collect: Pick<SurveySettingCollectVO, 'wechatLimitCount' | 'wechatLimitPeriod'>,
  enabled: boolean
) {
  collect.wechatLimitPeriod = enabled ? SurveyIpLimitPeriodEnum.DAY : null
  collect.wechatLimitCount = enabled ? 1 : null
}

/** 开启或关闭微信授权，授权只能在微信内完成，开启时同时开启仅微信内填写 */
function applyWechatAuth(
  collect: Pick<
    SurveySettingCollectVO,
    'wechatAuthEnabled' | 'wechatLimitCount' | 'wechatLimitPeriod' | 'wechatOnly'
  >,
  enabled: boolean
) {
  collect.wechatAuthEnabled = enabled
  if (enabled) {
    collect.wechatOnly = true
  }
  applyWechatLimit(collect, enabled)
}

/** 切换微信授权后的默认值；关闭后无法识别填写者时，不能暂存与回填 */
export function applyWechatAuthDefaults(form: SurveyCollectLinkageForm, enabled: boolean) {
  applyWechatAuth(form.collect, enabled)
  clearUnsupportedDraft(form)
}

/** 切换结果页后的默认值：外部投票开启 IP 限制，之后可手动关闭 */
export function applyResultTypeDefaults(form: SurveyCollectLinkageForm) {
  if (
    form.accessMode !== SurveyAccessModeEnum.PRIVATE &&
    form.collect.resultType === SurveyResultTypeEnum.VOTE &&
    form.collect.ipLimitCount === null
  ) {
    applyIpLimit(form.collect, true)
  }
}

/** 切换填写身份后的默认值 */
export function applyAccessModeDefaults(form: SurveyCollectLinkageForm) {
  const internal = form.accessMode === SurveyAccessModeEnum.PRIVATE
  const oldInternal = form.respondentScope !== null // 只有内部问卷有投放范围
  form.respondentScope = internal ? SurveyRespondentScopeEnum.ALL : null
  form.perRespondentLimit = isIdentifiedAccessMode(form.accessMode) ? 1 : null
  clearUnsupportedDraft(form)
  if (internal) {
    // 员工按账号识别，同一出口 IP、同一设备会有多名员工
    applyIpLimit(form.collect, false)
    applyDeviceLimit(form.collect, false)
    form.collect.captchaAfterCount = null
    // 员工在后台填写，不支持微信投放
    applyWechatAuth(form.collect, false)
    form.collect.wechatOnly = false
  } else if (oldInternal) {
    // 外部身份之间切换时，保留手动选择的 IP 限制
    applyResultTypeDefaults(form)
  }
}
