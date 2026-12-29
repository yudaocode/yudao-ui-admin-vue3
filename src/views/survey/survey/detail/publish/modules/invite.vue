<!-- 催填与邀请：提醒未填员工、发送邀请邮件 -->
<script lang="ts" setup>
import type { SurveyRespondentUnfilledCountRespVO } from '@/api/survey/survey/respondent'

import {
  getSurveyRespondentUnfilledCount,
  remindSurveyRespondentUnfilled,
  sendSurveyMailInvite
} from '@/api/survey/survey/respondent'
import { SurveyAccessModeEnum, SurveyStatusEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { isEmail } from '@/utils/validator'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyPublishInvite' })

const MAX_MANUAL_MAILS = 200

const message = useMessage()
const router = useRouter()
const { survey, readonly, setting } = useSettingContext()

const loading = ref(false)
const failed = ref(false)
const reminding = ref(false)
const sending = ref(false)
const count = ref<SurveyRespondentUnfilledCountRespVO>()
const channels = ref<string[]>(['NOTIFY'])
const range = ref('')
const mailText = ref('')
const internal = computed(() => setting.value.accessMode === SurveyAccessModeEnum.PRIVATE)
const collecting = computed(() => survey.value.status === SurveyStatusEnum.COLLECTING)
const ranges = computed(() => {
  const { accessMode } = setting.value
  let manualDisabledReason = ''
  if (internal.value) {
    manualDisabledReason = '内部员工问卷不能发给外部邮箱'
  } else if (accessMode === SurveyAccessModeEnum.WHITELIST) {
    manualDisabledReason = '外部白名单问卷只能发给名单内的人，请选择「未填写的外部名单」'
  }
  return [
    {
      value: 'INTERNAL_UNFILLED',
      label: '未填写的员工',
      disabledReason: internal.value ? '' : '填写身份为「内部员工」时可用'
    },
    {
      value: 'WHITELIST_UNFILLED',
      label: '未填写的外部名单',
      disabledReason:
        accessMode === SurveyAccessModeEnum.WHITELIST ? '' : '填写身份为「外部白名单」时可用'
    },
    { value: 'MANUAL', label: '手工填写邮箱', disabledReason: manualDisabledReason }
  ]
})
const mails = computed(() => [
  ...new Set(
    mailText.value
      .split(/[\s,;，；]+/)
      .map((item) => item.trim())
      .filter(Boolean)
  )
])
const invalidMails = computed(() => mails.value.filter((item) => !isEmail(item)))
const mailError = computed(() => {
  if (invalidMails.value.length > 0) {
    return `邮箱格式不正确：${invalidMails.value.slice(0, 3).join('、')}`
  }
  return mails.value.length > MAX_MANUAL_MAILS ? `单次最多 ${MAX_MANUAL_MAILS} 个邮箱` : ''
})
const sendable = computed(() => {
  const selected = ranges.value.find((item) => item.value === range.value)
  // 填写身份修改后，原来选中的收件范围可能已不可用
  if (!collecting.value || !selected || selected.disabledReason) {
    return false
  }
  return range.value !== 'MANUAL' || (mails.value.length > 0 && !mailError.value)
})

/** 加载未填统计 */
async function getCount() {
  loading.value = true
  failed.value = false
  try {
    count.value = await getSurveyRespondentUnfilledCount(survey.value.id)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 催填 */
async function handleRemind() {
  try {
    await message.confirm('将提醒未填写的员工，确定催填吗？')
  } catch {
    return
  }
  reminding.value = true
  try {
    const data = await remindSurveyRespondentUnfilled(survey.value.id, channels.value)
    message.success(`已提交 ${data.submitted} 人，跳过 ${data.skipped} 人`)
    await getCount()
  } finally {
    reminding.value = false
  }
}

/** 发送邀请邮件 */
async function handleSend() {
  const target = ranges.value.find((item) => item.value === range.value)?.label
  try {
    await message.confirm(
      range.value === 'MANUAL'
        ? `确定向 ${mails.value.length} 个邮箱发送邀请吗？`
        : `确定向「${target}」发送邀请邮件吗？没有邮箱的人会跳过。`
    )
  } catch {
    return
  }
  sending.value = true
  try {
    const data = await sendSurveyMailInvite({
      surveyId: survey.value.id,
      range: range.value,
      mails: range.value === 'MANUAL' ? mails.value : undefined
    })
    message.success(`已提交 ${data.submitted} 封，跳过 ${data.skipped} 人`)
    mailText.value = ''
  } finally {
    sending.value = false
  }
}

/** 初始化收件范围与未填统计 */
async function init() {
  range.value = ranges.value.find((item) => !item.disabledReason)?.value ?? ''
  if (internal.value) {
    await getCount()
  }
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <SurveySettingPanel title="催填与邀请" description="提醒未填写的员工，或用邮件发送填报链接">
    <ElAlert
      v-if="!collecting"
      type="warning"
      show-icon
      :closable="false"
      title="问卷不在收集中，暂时不能催填和发送邀请"
      class="!mb-16px"
    />
    <!-- 催填 -->
    <div class="mb-12px text-14px font-600">催填员工</div>
    <ElAlert
      v-if="!internal"
      type="info"
      show-icon
      :closable="false"
      title="填写身份为「内部员工」时，可以一键提醒未填写的员工"
    />
    <div v-else v-loading="loading" class="max-w-760px">
      <ElResult v-if="failed" icon="error" title="未填人数加载失败">
        <template #extra><ElButton @click="getCount">重试</ElButton></template>
      </ElResult>
      <template v-else-if="count">
        <div class="mb-14px flex gap-40px">
          <ElStatistic title="应填" :value="count.respondentCount" />
          <ElStatistic title="已填" :value="count.filledCount" />
          <ElStatistic title="未填" :value="count.unfilledCount" />
          <ElStatistic title="未填且没有邮箱" :value="count.noMailCount" />
        </div>
        <div v-if="count.anonymous" class="mb-10px text-12px text-[var(--el-color-warning)]">
          匿名问卷只显示人数，不提供未填写的名单
        </div>
        <template v-if="!readonly">
          <ElCheckboxGroup v-model="channels" class="mb-10px">
            <ElCheckbox value="NOTIFY">站内信</ElCheckbox>
            <ElCheckbox value="MAIL">邮件</ElCheckbox>
          </ElCheckboxGroup>
          <ElButton
            type="primary"
            :loading="reminding"
            :disabled="!collecting || channels.length === 0 || count.unfilledCount === 0"
            :title="count.unfilledCount === 0 ? '没有未填写的员工' : ''"
            @click="handleRemind"
          >
            一键催填
          </ElButton>
        </template>
      </template>
    </div>

    <!-- 邮件邀请 -->
    <div class="mb-12px mt-28px text-14px font-600">邮件邀请</div>
    <ElAlert
      v-if="!checkPermi(['survey:mail-invite:send'])"
      type="info"
      show-icon
      :closable="false"
      title="您没有发送邮件邀请的权限"
    />
    <ElForm v-else label-width="80px" class="max-w-760px">
      <ElFormItem label="收件人">
        <ElRadioGroup v-model="range">
          <ElTooltip
            v-for="item in ranges"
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
      <ElFormItem v-if="range === 'MANUAL'" label="邮箱" :error="mailError">
        <ElInput
          v-model="mailText"
          type="textarea"
          :rows="5"
          placeholder="多个邮箱用逗号、分号、空格或换行分隔"
        />
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          已识别 {{ mails.length }} 个，单次最多 {{ MAX_MANUAL_MAILS }} 个
        </div>
      </ElFormItem>
      <ElFormItem>
        <ElButton type="primary" :loading="sending" :disabled="!sendable" @click="handleSend">
          发送邀请
        </ElButton>
        <RouterLink
          v-if="router.hasRoute('SystemMailLog')"
          :to="{ name: 'SystemMailLog' }"
          class="ml-14px text-13px text-[var(--el-color-primary)]"
        >
          查看邮件日志
        </RouterLink>
      </ElFormItem>
      <div class="pl-80px text-12px leading-20px text-[var(--el-text-color-secondary)]">
        逐人单独发送，收件人互相不可见。来自邮件的答卷计入「邮件邀请」渠道
      </div>
    </ElForm>
  </SurveySettingPanel>
</template>
