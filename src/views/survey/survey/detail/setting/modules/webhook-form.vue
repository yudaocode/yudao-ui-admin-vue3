<!-- Webhook 订阅新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveySettingWebhookSaveVO, SurveySettingWebhookVO } from '@/api/survey/survey'
import type { SurveyWebhookTestReqVO } from '@/api/survey/webhook-log'

import { DICT_TYPE, SurveyWebhookEventEnum, SurveyWebhookPresetEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { isUrl } from '@/utils/validator'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyWebhookForm' })
const props = defineProps<{
  saveItem: (data: SurveySettingWebhookSaveVO) => Promise<void>
  testWebhook: (data: Omit<SurveyWebhookTestReqVO, 'surveyId'>) => Promise<void>
}>()

const { saving, setting } = useSettingContext()

const dialogVisible = ref(false)
const testing = ref(false)
const origin = ref<SurveySettingWebhookVO>() // 编辑前的订阅，新增时为空
const clearSecret = ref(false)
const formData = ref<SurveySettingWebhookSaveVO>(getDefaultData())
const formRules: FormRules = {
  name: [{ required: true, whitespace: true, message: '名称不能为空', trigger: 'blur' }],
  preset: [{ required: true, message: '渠道不能为空', trigger: 'change' }],
  url: [{ validator: validateUrl, trigger: 'blur' }],
  secret: [{ validator: validateSecret, trigger: 'blur' }],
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
    url: '',
    secret: '',
    resetSecret: false
  }
}

/** 校验推送地址：编辑时留空表示不修改 */
function validateUrl(_rule: unknown, value: string, callback: (error?: Error) => void) {
  if (!value) {
    callback(origin.value ? undefined : new Error('推送地址不能为空'))
    return
  }
  callback(isUrl(value) ? undefined : new Error('请输入 http 或 https 地址'))
}

/** 校验加签密钥：留空表示不设置或不修改 */
function validateSecret(_rule: unknown, value: string, callback: (error?: Error) => void) {
  const blank = !clearSecret.value && value && !value.trim()
  callback(blank ? new Error('加签密钥不能全为空格') : undefined)
}

/** 打开表单 */
function open(row?: SurveySettingWebhookVO) {
  origin.value = row
  clearSecret.value = false
  formData.value = getDefaultData()
  if (row) {
    const { enabled, events, id, name, preset } = row
    Object.assign(formData.value, { id, name, preset, enabled, events: [...events] })
  }
  formRef.value?.clearValidate()
  dialogVisible.value = true
}

/** 获取提交数据，未修改的地址和密钥不提交 */
function getSubmitData(): SurveySettingWebhookSaveVO {
  const { enabled, events, id, name, preset, resetSecret, secret, url } = formData.value
  const data: SurveySettingWebhookSaveVO = { id, name, preset, enabled, events }
  if (url) {
    data.url = url
  }
  if (signable.value && (secret || clearSecret.value)) {
    data.secret = clearSecret.value ? '' : secret
  }
  if (generic.value && resetSecret) {
    data.resetSecret = true
  }
  return data
}

/** 测试推送 */
async function handleTest() {
  const valid = await formRef.value?.validateField(['url', 'secret']).catch(() => false)
  if (!valid) {
    return
  }
  const { id, preset, secret, url } = getSubmitData()
  testing.value = true
  try {
    await props.testWebhook({ webhookId: id, preset, url, secret })
  } finally {
    testing.value = false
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
      <ElFormItem label="推送地址" prop="url" :required="!origin">
        <ElInput
          v-model="formData.url"
          maxlength="500"
          :placeholder="
            origin
              ? `${origin.urlMask}，留空表示不修改`
              : generic
                ? 'https://'
                : '粘贴群机器人的 Webhook 地址'
          "
        />
      </ElFormItem>
      <ElFormItem v-if="generic" label="签名密钥">
        <template v-if="origin">
          <ElCheckbox v-model="formData.resetSecret">重新生成密钥（原密钥立即失效）</ElCheckbox>
          <span
            v-if="origin.secretTail"
            class="ml-10px text-12px text-[var(--el-text-color-secondary)]"
          >
            当前尾号 {{ origin.secretTail }}
          </span>
        </template>
        <span v-else class="text-12px text-[var(--el-text-color-secondary)]">
          保存后由系统生成，只显示一次，用于校验推送来源
        </span>
      </ElFormItem>
      <ElFormItem v-else-if="signable" label="加签密钥" prop="secret">
        <ElInput
          v-model="formData.secret"
          show-password
          autocomplete="new-password"
          maxlength="128"
          :disabled="clearSecret"
          :placeholder="
            origin?.secretTail
              ? `已设置，尾号 ${origin.secretTail}，留空表示不修改`
              : '机器人开启「加签」时填写'
          "
        />
        <ElCheckbox v-if="origin?.secretTail" v-model="clearSecret">取消加签</ElCheckbox>
      </ElFormItem>
      <ElFormItem label="推送事件" prop="events">
        <ElCheckboxGroup v-model="formData.events">
          <ElCheckbox :value="SurveyWebhookEventEnum.ANSWER_SUBMIT">答卷提交</ElCheckbox>
          <ElCheckbox :value="SurveyWebhookEventEnum.ANSWER_STATUS_CHANGE">
            答卷作废或恢复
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
