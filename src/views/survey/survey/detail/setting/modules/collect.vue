<!-- 收集设置：填写身份、时间总量、防重、微信投放与结果页 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveySettingRespVO, SurveySettingUpdateCollectReqVO } from '@/api/survey/survey'

import { updateSurveyCollectSetting } from '@/api/survey/survey'
import { ImageUpload } from '@/components/upload'
import { toPlainText } from '@/utils'
import {
  DICT_TYPE,
  SurveyAccessModeEnum,
  SurveyCaptchaTriggerOptions,
  SurveyLimitPeriodOptions,
  SurveyStatusEnum,
  SurveyResultTypeEnum,
  SurveyRespondentScopeEnum,
  SurveyWeekdayOptions
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { isEmail, isUrl } from '@/utils/validator'
import { isRichText, SurveyRichTextDialog, toRichText } from '@/views/survey/components/designer'
import { DEFAULT_SUBMIT_CONFIRM_MESSAGE } from '@/views/survey/components/form'
import { vSurveyHtml } from '@/views/survey/components/widgets'
import { getPasswordError, MIN_PASSWORD_LENGTH } from '@/views/survey/utils'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext, useSettingForm } from '../../use-setting-context'
import {
  applyAccessModeDefaults,
  applyDeviceLimit,
  applyIpLimit,
  applyResultTypeDefaults,
  applyWechatAuthDefaults,
  applyWechatLimit,
  isDraftSupported,
  isIdentifiedAccessMode,
  MAX_ANSWER_TIME_LIMIT,
  MAX_LIMIT_COUNT,
  MAX_MIN_ANSWER_DURATION,
  MAX_NOTIFY_EMAIL_COUNT,
  MAX_RESULT_MESSAGE_LENGTH,
  MAX_SWITCH_SCREEN_COUNT,
  MAX_WECHAT_SHARE_DESC_LENGTH,
  MAX_WECHAT_SHARE_TITLE_LENGTH
} from './collect-form'
import WechatSharePreview from './wechat-share-preview.vue'

defineOptions({ name: 'SurveySettingCollect' })

const ACCESS_MODE_TIPS: Record<number, string> = {
  [SurveyAccessModeEnum.PUBLIC]: '任何人打开链接即可填写',
  [SurveyAccessModeEnum.PASSWORD]: '输入密码后填写，打开和提交时各验证一次',
  [SurveyAccessModeEnum.WHITELIST]: '仅名单内的外部人员可以填写，名单在「投放」中维护',
  [SurveyAccessModeEnum.PRIVATE]: '员工登录后台后，在「我的问卷」中填写'
}
const RESPONDENT_SCOPES = [
  { label: '全体员工', value: SurveyRespondentScopeEnum.ALL },
  { label: '指定员工', value: SurveyRespondentScopeEnum.SPECIFIED }
]

const { survey, readonly, save, setting } = useSettingContext()
const { formData, resetForm } = useSettingForm(buildForm)

const formRef = ref<FormInstance>()
const richTextDialogRef = ref<InstanceType<typeof SurveyRichTextDialog>>()
const anonymous = computed(() => setting.value.anonymous)
const internal = computed(() => formData.value.accessMode === SurveyAccessModeEnum.PRIVATE)
const limitable = computed(() => isIdentifiedAccessMode(formData.value.accessMode)) // 公开与密码访问没有稳定身份，不能按人限次
const draftable = computed(() => isDraftSupported(formData.value)) // 能否暂存与回填
const ipLimited = computed({
  get: () => formData.value.collect.ipLimitCount !== null,
  set: (value) => applyIpLimit(formData.value.collect, value)
}) // 是否限制同一 IP 的填写次数
const deviceLimited = computed({
  get: () => formData.value.collect.deviceLimitCount !== null,
  set: (value) => applyDeviceLimit(formData.value.collect, value)
}) // 是否限制同一设备的填写次数
const wechatLimited = computed({
  get: () => formData.value.collect.wechatLimitCount !== null,
  set: (value) => applyWechatLimit(formData.value.collect, value)
}) // 是否限制同一微信号的填写次数
const wechatAuthTip = computed(() => {
  if (anonymous.value) {
    return '填写前需要微信授权；匿名问卷只用于限制次数，不记录微信昵称'
  }
  if (formData.value.accessMode === SurveyAccessModeEnum.WHITELIST) {
    return '填写前需要微信授权；填写者以白名单身份为准，不记录微信昵称'
  }
  return '填写前需要微信授权，答卷会记录填写者的微信昵称'
}) // 微信授权填报的说明
const wechatShareDesc = computed(
  () => formData.value.collect.wechatShareDesc || toPlainText(survey.value.description ?? '')
) // 分享卡片的描述，没有填写时使用问卷说明
const captchaOnRepeat = computed({
  get: () => formData.value.collect.captchaAfterCount !== null,
  set: (value) => (formData.value.collect.captchaAfterCount = value ? 1 : null)
}) // 是否仅在同一 IP 重复作答时触发滑块验证
const resultMessageHtml = computed(() => {
  const text = formData.value.collect.resultMessage
  return isRichText(text) ? text : toRichText(toPlainText(text))
}) // 提交成功提示的富文本；历史纯文本转换后保留换行
const resultTypes = computed(() => [
  {
    value: SurveyResultTypeEnum.THANKS,
    label: '感谢语',
    disabledReason: getResultTypeDisabledReason(SurveyResultTypeEnum.THANKS)
  },
  {
    value: SurveyResultTypeEnum.REDIRECT,
    label: '跳转链接',
    disabledReason: getResultTypeDisabledReason(SurveyResultTypeEnum.REDIRECT)
  },
  {
    value: SurveyResultTypeEnum.VOTE,
    label: '投票结果',
    disabledReason: getResultTypeDisabledReason(SurveyResultTypeEnum.VOTE)
  },
  {
    value: SurveyResultTypeEnum.EVALUATION,
    label: '测评结果',
    disabledReason: getResultTypeDisabledReason(SurveyResultTypeEnum.EVALUATION)
  }
])
const formRules = computed<FormRules>(() => ({
  accessMode: [{ required: true, message: '填写身份不能为空', trigger: 'change' }],
  endTime: [{ validator: validateEndTime, trigger: 'change' }],
  maxAnswerCount: [{ validator: validateMaxAnswerCount, trigger: 'change' }],
  'collect.dailyStartTime': [
    {
      validator: (_rule, _value, callback) => {
        const { dailyEndTime, dailyStartTime } = formData.value.collect
        if (!dailyStartTime && !dailyEndTime) {
          callback()
        } else if (!dailyStartTime || !dailyEndTime) {
          callback(new Error('开始与结束时间须同时设置，或同时留空'))
        } else {
          callback(
            dailyStartTime < dailyEndTime ? undefined : new Error('结束时间必须晚于开始时间')
          )
        }
      },
      trigger: 'change'
    }
  ],
  'collect.minAnswerDuration': [
    {
      validator: (_rule, value, callback) => {
        const { answerTimeLimit } = formData.value.collect
        const invalid = value && answerTimeLimit && value >= answerTimeLimit * 60
        callback(invalid ? new Error('最短答题时长必须小于答题限时') : undefined)
      },
      trigger: 'change'
    }
  ],
  'collect.password': [{ validator: validatePassword, trigger: 'blur' }],
  'collect.redirectUrl': [{ validator: validateRedirectUrl, trigger: 'blur' }],
  'collect.notifyEmails': [{ validator: validateNotifyEmails, trigger: 'change' }]
}))

/** 构造表单 */
function buildForm(data: SurveySettingRespVO) {
  const { hasPassword: _hasPassword, ...collect } = data.collect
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

/** 结果页不可选的原因 */
function getResultTypeDisabledReason(type: number) {
  if (type === SurveyResultTypeEnum.VOTE && anonymous.value) {
    return '匿名问卷不支持公开投票结果'
  }
  if (type === SurveyResultTypeEnum.EVALUATION && !setting.value.evaluation?.enabled) {
    return '请先在「测评计分」中启用测评'
  }
  return undefined
}

/** 校验截止时间 */
function validateEndTime(_rule: unknown, value: Date | null, callback: (error?: Error) => void) {
  const { startTime } = formData.value
  const invalid = value && startTime && Number(value) <= Number(startTime)
  callback(invalid ? new Error('截止时间必须晚于开始时间') : undefined)
}

/** 校验回收上限：0 或留空为不限，否则须为正整数 */
function validateMaxAnswerCount(
  _rule: unknown,
  value: number | null | undefined,
  callback: (error?: Error) => void
) {
  const empty = value === null || value === undefined
  const valid = empty || (Number.isInteger(value) && value >= 0)
  callback(valid ? undefined : new Error('回收上限须为正整数，0 或留空表示不限'))
}

/** 校验访问密码：首次使用密码访问时必填，留空表示不修改 */
function validatePassword(_rule: unknown, value: string, callback: (error?: Error) => void) {
  const missing = !value && !setting.value.collect.hasPassword
  const error = missing ? '请设置访问密码' : getPasswordError(value)
  callback(error ? new Error(error) : undefined)
}

/** 校验跳转地址 */
function validateRedirectUrl(_rule: unknown, value: string, callback: (error?: Error) => void) {
  const valid = isUrl(value)
  callback(valid ? undefined : new Error('请输入 http 或 https 地址'))
}

/** 校验额外通知邮箱 */
function validateNotifyEmails(_rule: unknown, value: string[], callback: (error?: Error) => void) {
  const invalid = value.find((email) => !isEmail(email))
  callback(invalid ? new Error(`邮箱「${invalid}」格式不正确`) : undefined)
}

/** 更新额外通知邮箱，统一为小写后去重；清空时没有值 */
function handleNotifyEmailsChange(value?: string[]) {
  const emails = (value ?? []).map((email) => email.trim().toLowerCase()).filter(Boolean)
  formData.value.collect.notifyEmails = [...new Set(emails)]
}

/** 编辑提交成功提示 */
function handleResultMessageEdit() {
  richTextDialogRef.value?.open({
    title: '编辑提交成功提示',
    value: resultMessageHtml.value,
    maxLength: MAX_RESULT_MESSAGE_LENGTH,
    colorEnabled: true,
    onConfirm: (html) => {
      formData.value.collect.resultMessage = html
    }
  })
}

/** 切换填写身份：带出投放范围、每人次数与防重默认值 */
function handleAccessModeChange() {
  applyAccessModeDefaults(formData.value)
}

/** 切换微信授权：带出仅微信内填写与微信号限制；关闭后不能识别填写者时，一并关闭暂存与回填 */
function handleWechatAuthChange(value: boolean | number | string) {
  applyWechatAuthDefaults(formData.value, Boolean(value))
}

/** 切换结果页：外部投票默认开启 IP 限制 */
function handleResultTypeChange() {
  applyResultTypeDefaults(formData.value)
}

/** 保存 */
async function handleSave() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const { collect, ...data } = formData.value
  const { password, ...collectData } = collect
  const params: SurveySettingUpdateCollectReqVO = {
    ...data,
    maxAnswerCount: data.maxAnswerCount ?? 0,
    surveyId: setting.value.surveyId,
    collect: collectData
  }
  if (password && data.accessMode === SurveyAccessModeEnum.PASSWORD) {
    params.collect.password = password
  }
  // 关闭邮件通知后不展示邮箱，也不校验格式，去掉其中不正确的邮箱
  if (!collect.ownerMailEnabled) {
    params.collect.notifyEmails = collect.notifyEmails.filter((email) => isEmail(email))
  }
  // 提交请求
  await save(() => updateSurveyCollectSetting(params))
}
</script>

<template>
  <SurveySettingPanel
    title="收集设置"
    description="保存后立即对正在收集的问卷生效，无需重新发布"
    savable
    @save="handleSave"
    @reset="resetForm"
  >
    <ElAlert
      v-if="survey.status === SurveyStatusEnum.COLLECTING && !readonly"
      type="warning"
      show-icon
      :closable="false"
      title="问卷正在收集，修改填写身份或限制会立即影响填写者"
      class="!mb-16px"
    />
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :disabled="readonly"
      label-width="150px"
      class="max-w-820px pb-72px"
    >
      <!-- 填写身份 -->
      <div class="mb-16px text-14px font-600">填写身份</div>
      <ElFormItem label="填写身份" prop="accessMode">
        <ElRadioGroup v-model="formData.accessMode" @change="handleAccessModeChange">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.SURVEY_ACCESS_MODE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
        <div class="setting-tip w-full">{{ ACCESS_MODE_TIPS[formData.accessMode] }}</div>
      </ElFormItem>
      <ElFormItem
        v-if="formData.accessMode === SurveyAccessModeEnum.PASSWORD"
        label="访问密码"
        prop="collect.password"
        :required="!setting.collect.hasPassword"
      >
        <ElInput
          v-model="formData.collect.password"
          show-password
          autocomplete="new-password"
          maxlength="32"
          :placeholder="
            setting.collect.hasPassword
              ? '已设置，留空表示不修改'
              : `请输入访问密码，至少 ${MIN_PASSWORD_LENGTH} 位`
          "
          class="!w-320px"
        />
      </ElFormItem>
      <ElFormItem v-if="internal" label="投放范围" prop="respondentScope">
        <ElRadioGroup
          :model-value="formData.respondentScope ?? undefined"
          @update:model-value="(value) => (formData.respondentScope = Number(value))"
        >
          <ElRadio v-for="item in RESPONDENT_SCOPES" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
        <div
          v-if="formData.respondentScope === SurveyRespondentScopeEnum.SPECIFIED"
          class="setting-tip w-full"
        >
          在「投放」的填报对象中添加员工
        </div>
      </ElFormItem>

      <!-- 时间与数量 -->
      <div class="mb-16px mt-26px text-14px font-600">时间与数量</div>
      <ElFormItem label="开始时间" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          type="datetime"
          value-format="x"
          placeholder="不限"
          class="!w-320px"
        />
      </ElFormItem>
      <ElFormItem label="截止时间" prop="endTime">
        <ElDatePicker
          v-model="formData.endTime"
          type="datetime"
          value-format="x"
          placeholder="不限"
          class="!w-320px"
        />
      </ElFormItem>
      <ElFormItem prop="collect.allowedWeekdays">
        <template #label>
          <Tooltip title="开放星期" message="只在选中的星期可以填写，不选表示每天开放" />
        </template>
        <ElCheckboxGroup v-model="formData.collect.allowedWeekdays">
          <ElCheckbox
            v-for="item in SurveyWeekdayOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElCheckboxGroup>
      </ElFormItem>
      <ElFormItem prop="collect.dailyStartTime">
        <template #label>
          <Tooltip title="每日可填时段" message="只在每天的该时段内可以打开和提交，留空表示全天" />
        </template>
        <ElTimePicker
          v-model="formData.collect.dailyStartTime"
          format="HH:mm"
          value-format="HH:mm"
          placeholder="开始时间"
          class="!w-145px"
        />
        <span class="mx-10px">至</span>
        <ElTimePicker
          v-model="formData.collect.dailyEndTime"
          format="HH:mm"
          value-format="HH:mm"
          placeholder="结束时间"
          class="!w-145px"
        />
      </ElFormItem>
      <ElFormItem prop="collect.answerTimeLimit">
        <template #label>
          <Tooltip
            title="答题限时"
            :message="`单位：分钟，可填 1 至 ${MAX_ANSWER_TIME_LIMIT}，留空表示不限时；倒计时结束将自动提交已作答内容`"
          />
        </template>
        <ElInputNumber
          v-model="formData.collect.answerTimeLimit"
          :min="1"
          :max="MAX_ANSWER_TIME_LIMIT"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="不限时"
          class="!w-160px"
          @change="formRef?.validateField('collect.minAnswerDuration', () => undefined)"
        />
        <span class="ml-8px">分钟</span>
      </ElFormItem>
      <ElFormItem prop="collect.minAnswerDuration">
        <template #label>
          <Tooltip
            title="最短答题时长"
            :message="`单位：秒，可填 1 至 ${MAX_MIN_ANSWER_DURATION}，留空表示不限；作答时长不足时禁止提交，防止敷衍秒交`"
          />
        </template>
        <ElInputNumber
          v-model="formData.collect.minAnswerDuration"
          :min="1"
          :max="MAX_MIN_ANSWER_DURATION"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="不限"
          class="!w-160px"
        />
        <span class="ml-8px">秒</span>
      </ElFormItem>
      <ElFormItem prop="collect.switchScreenMonitorEnabled">
        <template #label>
          <Tooltip
            title="切屏监测"
            message="填写者离开答题页面时累计切屏次数，返回后提醒；手机上拍照、选择文件也可能被计为切屏"
          />
        </template>
        <ElSwitch
          v-model="formData.collect.switchScreenMonitorEnabled"
          @change="formData.collect.maxSwitchScreenCount = null"
        />
      </ElFormItem>
      <ElFormItem
        v-if="formData.collect.switchScreenMonitorEnabled"
        prop="collect.maxSwitchScreenCount"
      >
        <template #label>
          <Tooltip
            title="切屏上限"
            :message="`可填 1 至 ${MAX_SWITCH_SCREEN_COUNT}，达到后自动提交已作答内容；留空表示只记录与提醒，不自动交卷`"
          />
        </template>
        <ElInputNumber
          v-model="formData.collect.maxSwitchScreenCount"
          :min="1"
          :max="MAX_SWITCH_SCREEN_COUNT"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="不自动交卷"
          class="!w-160px"
        />
        <span class="ml-8px">次</span>
      </ElFormItem>
      <ElFormItem label="回收上限" prop="maxAnswerCount">
        <ElInputNumber
          v-model="formData.maxAnswerCount"
          :min="0"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="不限"
          class="!w-160px"
        />
        <span class="ml-8px">份</span>
        <span class="setting-tip ml-12px">
          已回收 {{ survey.answerCount }} 份，上限不能小于已回收数；0 或留空表示不限
        </span>
      </ElFormItem>
      <ElFormItem label="停止后提示" prop="collect.closedMessage">
        <ElInput
          v-model="formData.collect.closedMessage"
          maxlength="200"
          show-word-limit
          placeholder="暂停、到期、收满或不在可填写时段时，展示给填写者的文字"
        />
      </ElFormItem>

      <!-- 防止重复填写 -->
      <div class="mb-16px mt-26px text-14px font-600">防止重复填写</div>
      <ElFormItem label="每人次数" prop="perRespondentLimit">
        <ElInputNumber
          v-model="formData.perRespondentLimit"
          :disabled="!limitable"
          :min="1"
          :max="MAX_LIMIT_COUNT"
          :precision="0"
          :value-on-clear="null"
          controls-position="right"
          placeholder="不限"
          class="!w-160px"
        />
        <span class="ml-8px">次</span>
        <span class="setting-tip ml-12px">
          {{
            limitable
              ? `留空表示不限，最多 ${MAX_LIMIT_COUNT} 次`
              : '公开和密码访问无法识别填写者，不能按人限制，可使用下方的 IP、设备限制'
          }}
        </span>
      </ElFormItem>
      <ElFormItem label="IP 限制">
        <div class="flex items-center gap-10px">
          <ElSwitch v-model="ipLimited" :disabled="internal" />
          <span v-if="internal" class="setting-tip"> 内部问卷按员工账号识别，不使用 IP 限制 </span>
          <template v-else-if="ipLimited">
            <span>同一 IP</span>
            <ElSelect v-model="formData.collect.ipLimitPeriod" class="!w-110px">
              <ElOption
                v-for="item in SurveyLimitPeriodOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
            <span>最多</span>
            <ElInputNumber
              v-model="formData.collect.ipLimitCount"
              :min="1"
              :max="MAX_LIMIT_COUNT"
              :precision="0"
              :value-on-clear="1"
              controls-position="right"
              class="!w-120px"
            />
            <span>次</span>
            <span class="setting-tip">可填 1 至 {{ MAX_LIMIT_COUNT }}</span>
          </template>
        </div>
      </ElFormItem>
      <ElFormItem v-if="!internal">
        <template #label>
          <Tooltip
            title="设备限制"
            message="按浏览器识别设备，更换浏览器或清除浏览器数据后会重新计数；需要严格限制时，请同时开启 IP 限制"
          />
        </template>
        <div class="flex items-center gap-10px">
          <ElSwitch v-model="deviceLimited" />
          <template v-if="deviceLimited">
            <span>同一设备</span>
            <ElSelect v-model="formData.collect.deviceLimitPeriod" class="!w-110px">
              <ElOption
                v-for="item in SurveyLimitPeriodOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
            <span>最多</span>
            <ElInputNumber
              v-model="formData.collect.deviceLimitCount"
              :min="1"
              :max="MAX_LIMIT_COUNT"
              :precision="0"
              :value-on-clear="1"
              controls-position="right"
              class="!w-120px"
            />
            <span>次</span>
            <span class="setting-tip">可填 1 至 {{ MAX_LIMIT_COUNT }}</span>
          </template>
        </div>
      </ElFormItem>
      <ElFormItem label="滑块验证">
        <ElSwitch v-model="formData.collect.captchaEnabled" :disabled="internal" />
        <span class="setting-tip ml-10px">
          {{ internal ? '员工已登录，不需要滑块验证' : '提交前拖动滑块，减少机器填写' }}
        </span>
      </ElFormItem>
      <ElFormItem v-if="!internal && formData.collect.captchaEnabled" label="触发条件">
        <ElRadioGroup v-model="captchaOnRepeat">
          <ElRadio
            v-for="item in SurveyCaptchaTriggerOptions"
            :key="item.label"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
        <div v-if="captchaOnRepeat" class="w-full flex items-center gap-10px">
          <span>提交达到</span>
          <ElInputNumber
            v-model="formData.collect.captchaAfterCount"
            :min="1"
            :max="MAX_LIMIT_COUNT"
            :precision="0"
            :value-on-clear="1"
            controls-position="right"
            class="!w-120px"
          />
          <span>次后触发</span>
          <span class="setting-tip">可填 1 至 {{ MAX_LIMIT_COUNT }}</span>
        </div>
      </ElFormItem>

      <!-- 微信投放与分享 -->
      <template v-if="!internal">
        <div class="mb-16px mt-26px text-14px font-600">微信投放与分享</div>
        <ElFormItem label="仅允许微信内填写" prop="collect.wechatOnly">
          <ElSwitch
            v-model="formData.collect.wechatOnly"
            :disabled="formData.collect.wechatAuthEnabled"
          />
          <span class="setting-tip ml-10px">
            {{
              formData.collect.wechatAuthEnabled
                ? '微信授权只能在微信内完成，已自动开启'
                : '在微信外打开时，提示使用微信扫码填写'
            }}
          </span>
        </ElFormItem>
        <ElFormItem label="微信授权填报" prop="collect.wechatAuthEnabled">
          <ElSwitch
            :model-value="formData.collect.wechatAuthEnabled"
            @change="handleWechatAuthChange"
          />
          <span class="setting-tip ml-10px">{{ wechatAuthTip }}</span>
          <ElAlert
            v-if="formData.collect.wechatAuthEnabled && setting.wechatMpConfigured === false"
            type="warning"
            show-icon
            :closable="false"
            title="当前租户尚未在「系统管理 → 社交客户端」配置微信公众号，保存后需完成配置方可正式生效"
            class="!mt-8px"
          />
        </ElFormItem>
        <ElFormItem v-if="formData.collect.wechatAuthEnabled" label="微信号限制">
          <div class="flex items-center gap-10px">
            <ElSwitch v-model="wechatLimited" />
            <template v-if="wechatLimited">
              <span>每个微信号</span>
              <ElSelect v-model="formData.collect.wechatLimitPeriod" class="!w-110px">
                <ElOption
                  v-for="item in SurveyLimitPeriodOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </ElSelect>
              <span>最多</span>
              <ElInputNumber
                v-model="formData.collect.wechatLimitCount"
                :min="1"
                :max="MAX_LIMIT_COUNT"
                :precision="0"
                :value-on-clear="1"
                controls-position="right"
                class="!w-120px"
              />
              <span>次</span>
              <span class="setting-tip">可填 1 至 {{ MAX_LIMIT_COUNT }}</span>
            </template>
          </div>
        </ElFormItem>
        <ElFormItem label="分享标题" prop="collect.wechatShareTitle">
          <ElInput
            v-model="formData.collect.wechatShareTitle"
            :maxlength="MAX_WECHAT_SHARE_TITLE_LENGTH"
            show-word-limit
            placeholder="留空时使用问卷标题"
          />
        </ElFormItem>
        <ElFormItem label="分享描述" prop="collect.wechatShareDesc">
          <ElInput
            v-model="formData.collect.wechatShareDesc"
            type="textarea"
            :rows="2"
            :maxlength="MAX_WECHAT_SHARE_DESC_LENGTH"
            show-word-limit
            placeholder="留空时使用问卷说明"
          />
        </ElFormItem>
        <ElFormItem prop="collect.wechatShareImage">
          <template #label>
            <Tooltip title="分享图标" message="建议使用不小于 300 × 300 像素的正方形图片" />
          </template>
          <ImageUpload
            v-model="formData.collect.wechatShareImage"
            height="90px"
            width="90px"
            directory="survey-design"
            :disabled="readonly"
          />
        </ElFormItem>
        <ElFormItem label="分享卡片预览">
          <WechatSharePreview
            :title="formData.collect.wechatShareTitle || survey.title"
            :description="wechatShareDesc"
            :image="formData.collect.wechatShareImage"
          />
          <div class="setting-tip w-full">在微信内打开问卷后，转发给好友或朋友圈时生效</div>
        </ElFormItem>
      </template>

      <!-- 暂存与回填 -->
      <div class="mb-16px mt-26px text-14px font-600">暂存与回填</div>
      <ElFormItem prop="collect.tempSaveEnabled">
        <template #label>
          <Tooltip
            title="云端暂存续填"
            message="填写者可以把未填完的内容暂存到云端，7 天内换设备继续填写；内部员工、外部白名单，或开启微信授权填报时可开启"
          />
        </template>
        <ElSwitch v-model="formData.collect.tempSaveEnabled" :disabled="!draftable" />
      </ElFormItem>
      <ElFormItem prop="collect.fillLastAnswer">
        <template #label>
          <Tooltip
            title="自动回填上次答卷"
            message="再次填写时，自动带出上次提交的有效答卷；内部员工、外部白名单，或开启微信授权填报的非匿名问卷可开启"
          />
        </template>
        <ElSwitch v-model="formData.collect.fillLastAnswer" :disabled="!draftable || anonymous" />
      </ElFormItem>

      <!-- 提交之前 -->
      <div class="mb-16px mt-26px text-14px font-600">提交之前</div>
      <ElFormItem prop="collect.submitConfirmEnabled">
        <template #label>
          <Tooltip
            title="提交前二次确认"
            message="填写者点击提交按钮后，先弹出确认框；答题限时结束或切屏达到上限后的自动提交不需要确认"
          />
        </template>
        <ElSwitch v-model="formData.collect.submitConfirmEnabled" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.collect.submitConfirmEnabled"
        label="确认提示语"
        prop="collect.submitConfirmMessage"
      >
        <ElInput
          v-model="formData.collect.submitConfirmMessage"
          maxlength="200"
          show-word-limit
          :placeholder="DEFAULT_SUBMIT_CONFIRM_MESSAGE"
        />
      </ElFormItem>

      <!-- 提交之后 -->
      <div class="mb-16px mt-26px text-14px font-600">提交之后</div>
      <ElFormItem label="结果页">
        <ElRadioGroup v-model="formData.collect.resultType" @change="handleResultTypeChange">
          <ElTooltip
            v-for="item in resultTypes"
            :key="item.value"
            :content="item.disabledReason"
            :disabled="!item.disabledReason"
          >
            <ElRadio :value="item.value" :disabled="!!item.disabledReason">
              {{ item.label }}
            </ElRadio>
          </ElTooltip>
        </ElRadioGroup>
      </ElFormItem>
      <template v-if="formData.collect.resultType === SurveyResultTypeEnum.REDIRECT">
        <ElFormItem label="跳转地址" prop="collect.redirectUrl" required>
          <ElInput v-model="formData.collect.redirectUrl" maxlength="500" placeholder="https://" />
        </ElFormItem>
        <ElFormItem label="携带答卷编号" prop="collect.redirectWithAnswerId">
          <ElSwitch v-model="formData.collect.redirectWithAnswerId" :disabled="anonymous" />
          <span class="setting-tip ml-10px">
            {{
              anonymous
                ? '匿名问卷不支持回传答卷编号'
                : '跳转时携带答卷编号（dataId），用于在目标页面关联本次提交'
            }}
          </span>
        </ElFormItem>
      </template>
      <ElFormItem
        v-else-if="formData.collect.resultType === SurveyResultTypeEnum.VOTE"
        label="展示题目"
      >
        <div class="setting-tip w-full">
          提交后公开全部选择、评分、量表、NPS、滑块、排序，以及矩阵单选、多选、量表和评分题的统计结果
        </div>
        <div v-if="!internal" class="setting-tip w-full">
          外部投票默认开启 IP 限制，可在「防止重复填写」中调整
        </div>
      </ElFormItem>
      <ElFormItem label="提交成功提示" prop="collect.resultMessage">
        <div
          v-if="resultMessageHtml"
          v-survey-html="resultMessageHtml"
          class="result-message mb-8px max-h-240px w-full overflow-auto border border-[var(--el-border-color)] rounded-4px border-solid px-12px py-8px leading-22px"
        ></div>
        <ElButton @click="handleResultMessageEdit">
          <Icon icon="ep:edit" class="mr-5px" /> {{ resultMessageHtml ? '编辑' : '设置提示' }}
        </ElButton>
        <ElButton v-if="resultMessageHtml" @click="formData.collect.resultMessage = ''">
          清空
        </ElButton>
        <span v-else class="setting-tip ml-10px">未设置时，展示「提交成功，感谢您的参与」</span>
      </ElFormItem>
      <ElFormItem prop="collect.resultImageUrl">
        <template #label>
          <Tooltip title="结果页配图" message="展示在结果页顶部，例如感谢海报、活动二维码" />
        </template>
        <ImageUpload
          v-model="formData.collect.resultImageUrl"
          height="90px"
          width="160px"
          directory="survey-design"
          :disabled="readonly"
        />
      </ElFormItem>

      <!-- 审核与核销 -->
      <div class="mb-16px mt-26px text-14px font-600">审核与核销</div>
      <ElFormItem prop="collect.auditEnabled">
        <template #label>
          <Tooltip
            title="答卷审核"
            message="开启后，新提交的有效答卷为「待审核」，在「数据」中审核；审核结果不影响统计、名额与回收数量"
          />
        </template>
        <ElSwitch v-model="formData.collect.auditEnabled" />
      </ElFormItem>
      <ElFormItem prop="collect.checkInEnabled">
        <template #label>
          <Tooltip
            title="签到核销码"
            message="开启后，新提交的有效答卷生成核销码与二维码，现场出示后在「数据」中扫码核销"
          />
        </template>
        <ElSwitch v-model="formData.collect.checkInEnabled" :disabled="anonymous" />
        <span v-if="anonymous" class="setting-tip ml-10px">匿名问卷不支持签到核销</span>
      </ElFormItem>

      <!-- 通知 -->
      <div class="mb-16px mt-26px text-14px font-600">通知</div>
      <ElFormItem label="邮件通知">
        <ElSwitch v-model="formData.collect.ownerMailEnabled" />
        <span class="setting-tip ml-10px">
          收到新答卷时，发送到负责人（{{ survey.ownerName }}）的系统账号邮箱
        </span>
      </ElFormItem>
      <ElFormItem
        v-if="formData.collect.ownerMailEnabled"
        label="额外通知邮箱"
        prop="collect.notifyEmails"
      >
        <ElInputTag
          :model-value="formData.collect.notifyEmails"
          :max="MAX_NOTIFY_EMAIL_COUNT"
          :delimiter="/[,，;；\s]+/"
          clearable
          placeholder="请输入邮箱，多个邮箱用回车或逗号分隔"
          class="!w-full"
          @update:model-value="handleNotifyEmailsChange"
        />
        <div class="setting-tip w-full">
          除问卷负责人外，新答卷提交时同步邮件通知这些邮箱，最多 {{ MAX_NOTIFY_EMAIL_COUNT }} 个
        </div>
      </ElFormItem>
    </ElForm>

    <SurveyRichTextDialog ref="richTextDialogRef" />
  </SurveySettingPanel>
</template>

<style lang="scss" scoped>
.setting-tip {
  font-size: 12px;
  line-height: 20px;
  color: var(--el-text-color-secondary);
}

.result-message {
  overflow-wrap: anywhere;

  :deep(p) {
    margin: 0 0 8px;
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 24px;
    margin: 0 0 8px;
  }

  :deep(img) {
    height: auto;
    max-width: 100%;
  }
}
</style>
