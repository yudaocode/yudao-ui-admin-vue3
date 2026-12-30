<!-- Webhook 订阅新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveySettingWebhookSaveVO, SurveySettingWebhookVO } from '@/api/survey/survey'
import type { SurveyWebhookTestReqVO } from '@/api/survey/webhook-log'

import { useClipboard } from '@/hooks/web/useClipboard'
import {
  DICT_TYPE,
  SurveyWebhookEventEnum,
  SurveyWebhookEventOptions,
  SurveyWebhookMethodEnum,
  SurveyWebhookMethodOptions,
  SurveyWebhookPresetEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { isUrl } from '@/utils/validator'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyWebhookForm' })
const props = defineProps<{
  saveItem: (data: SurveySettingWebhookSaveVO) => Promise<void>
  testWebhook: (data: Omit<SurveyWebhookTestReqVO, 'surveyId'>) => Promise<void>
}>()

const message = useMessage()
const { copy } = useClipboard()
const { saving, setting } = useSettingContext()

const dialogVisible = ref(false)
const testing = ref(false)
const origin = ref<SurveySettingWebhookVO>() // 编辑前的订阅，新增时为空
const formData = ref<SurveySettingWebhookSaveVO>(getDefaultData())
const formRules: FormRules = {
  name: [{ required: true, whitespace: true, message: '名称不能为空', trigger: 'blur' }],
  preset: [{ required: true, message: '渠道不能为空', trigger: 'change' }],
  url: [
    { required: true, message: '推送地址不能为空', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        callback(!value || isUrl(value) ? undefined : new Error('请输入 http 或 https 地址'))
      },
      trigger: 'blur'
    }
  ],
  secret: [{ whitespace: true, message: '加签密钥不能全为空格', trigger: 'blur' }],
  events: [{ required: true, type: 'array', message: '请至少选择一个事件', trigger: 'change' }]
}
const formRef = ref<FormInstance>()
const generic = computed(() => formData.value.preset === SurveyWebhookPresetEnum.GENERIC)
const signable = computed(
  () =>
    formData.value.preset === SurveyWebhookPresetEnum.DINGTALK ||
    formData.value.preset === SurveyWebhookPresetEnum.FEISHU
) // 钉钉、飞书的加签密钥由平台生成，需要填写

/** 表单默认值 */
function getDefaultData(): SurveySettingWebhookSaveVO {
  return {
    name: '',
    preset: SurveyWebhookPresetEnum.GENERIC,
    enabled: true,
    events: [SurveyWebhookEventEnum.ANSWER_SUBMIT],
    method: SurveyWebhookMethodEnum.POST,
    url: '',
    secret: '',
    resetSecret: false
  }
}

/** 打开表单 */
function open(row?: SurveySettingWebhookVO) {
  origin.value = row
  formData.value = getDefaultData()
  if (row) {
    const { enabled, events, id, method, name, preset, secret, url } = row
    Object.assign(formData.value, {
      id,
      name,
      preset,
      enabled,
      events: [...events],
      method: method || SurveyWebhookMethodEnum.POST,
      url,
      secret: secret ?? ''
    })
  }
  formRef.value?.clearValidate()
  dialogVisible.value = true
}

/** 获取提交数据，只保留所选渠道支持的配置 */
function getSubmitData(): SurveySettingWebhookSaveVO {
  const { method, resetSecret, secret } = formData.value
  return {
    ...formData.value,
    method: generic.value ? method : undefined,
    secret: signable.value ? secret : undefined,
    resetSecret: generic.value ? resetSecret : undefined
  }
}

/** 测试推送 */
async function handleTest() {
  const valid = await formRef.value?.validateField(['url', 'secret']).catch(() => false)
  if (!valid) {
    return
  }
  const { id, method, preset, secret, url } = getSubmitData()
  testing.value = true
  try {
    await props.testWebhook({ webhookId: id, preset, method, url, secret })
  } finally {
    testing.value = false
  }
}

/** 复制签名密钥 */
async function handleCopySecret(secret: string) {
  if (await copy(secret)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  await props.saveItem(getSubmitData())
  dialogVisible.value = false
}

/** 设置重新加载后关闭弹窗，避免用旧内容覆盖最新设置 */
watch(setting, () => {
  dialogVisible.value = false
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="origin ? '编辑订阅' : '新增订阅'" width="620">
    <ElForm
      ref="formRef"
      v-loading="saving"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="formData.name"
          maxlength="50"
          show-word-limit
          placeholder="请输入订阅名称"
        />
      </ElFormItem>
      <ElFormItem label="渠道" prop="preset">
        <ElRadioGroup v-model="formData.preset" :disabled="!!origin">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.SURVEY_WEBHOOK_PRESET)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
        <div v-if="origin" class="w-full text-12px text-[var(--el-text-color-secondary)]">
          渠道保存后不能修改，如需更换请新增订阅
        </div>
      </ElFormItem>
      <ElFormItem label="推送地址" prop="url">
        <ElInput
          v-model="formData.url"
          maxlength="500"
          :placeholder="generic ? 'https://' : '粘贴群机器人的 Webhook 地址'"
        />
      </ElFormItem>
      <ElFormItem v-if="generic" label="请求方式" prop="method">
        <ElRadioGroup v-model="formData.method">
          <ElRadio v-for="item in SurveyWebhookMethodOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
        <div class="mt-4px w-full text-12px leading-18px text-[var(--el-text-color-secondary)]">
          GET 会把核心参数拼接在地址的查询串中，并继续携带签名请求头；地址过长时不带完整内容
        </div>
      </ElFormItem>
      <ElFormItem v-if="generic" label="签名密钥">
        <template v-if="origin">
          <ElInput
            v-if="formData.secret"
            :model-value="formData.secret"
            readonly
            show-password
            autocomplete="new-password"
          >
            <template #append>
              <ElButton @click="handleCopySecret(formData.secret)">复制</ElButton>
            </template>
          </ElInput>
          <ElCheckbox v-model="formData.resetSecret">重新生成密钥（原密钥立即失效）</ElCheckbox>
        </template>
        <span v-else class="text-12px text-[var(--el-text-color-secondary)]">
          保存后自动生成，用于校验推送来源
        </span>
      </ElFormItem>
      <ElFormItem v-else-if="signable" label="加签密钥" prop="secret">
        <ElInput
          v-model="formData.secret"
          show-password
          autocomplete="new-password"
          maxlength="128"
          placeholder="机器人开启「加签」时填写，留空表示不加签"
        />
      </ElFormItem>
      <ElFormItem label="推送事件" prop="events">
        <ElCheckboxGroup v-model="formData.events">
          <ElCheckbox
            v-for="item in SurveyWebhookEventOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElCheckbox>
        </ElCheckboxGroup>
      </ElFormItem>
      <ElFormItem label="启用">
        <ElSwitch v-model="formData.enabled" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :loading="testing" :disabled="saving" @click="handleTest">发送测试</ElButton>
      <ElButton type="primary" :disabled="saving || testing" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
