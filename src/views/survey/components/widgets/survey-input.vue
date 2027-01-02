<!-- 文本输入：单行、多行、数字、手机号、邮箱、身份证 -->
<script lang="ts" setup>
import type { SurveyTextKey } from '@/views/survey/utils/fill-i18n'

import type { SurveyWidgetProps } from './types'

import { getCodePointLength } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { getIntProp, getNumberProp, getProp, isSmsVerified, toText } from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import NumberField from './controls/number-field.vue'
import OcrButton from './controls/ocr-button.vue'
import SmsCodeField from './controls/sms-code-field.vue'
import { SMS_CODE_COLUMN_KEY } from './validation'

defineOptions({ name: 'SurveyInput' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const INPUT_ATTRS: Record<
  string,
  {
    autocomplete?: string
    inputmode?: 'email' | 'numeric' | 'tel' | 'text'
    placeholder: SurveyTextKey
  }
> = {
  [SurveyQuestionTypeEnum.INPUT_TEXT]: { placeholder: 'inputPlaceholder' },
  [SurveyQuestionTypeEnum.INPUT_TEXTAREA]: { placeholder: 'inputPlaceholder' },
  [SurveyQuestionTypeEnum.INPUT_MOBILE]: {
    autocomplete: 'tel',
    inputmode: 'tel',
    placeholder: 'mobilePlaceholder'
  },
  [SurveyQuestionTypeEnum.INPUT_EMAIL]: {
    autocomplete: 'email',
    inputmode: 'email',
    placeholder: 'emailPlaceholder'
  },
  [SurveyQuestionTypeEnum.INPUT_ID_CARD]: {
    autocomplete: 'off',
    inputmode: 'text',
    placeholder: 'idCardPlaceholder'
  }
} // 输入框属性：手机键盘类型、自动填充与默认提示

const ScanCodeDialog = defineAsyncComponent(() => import('./controls/scan-code-dialog.vue')) // 点击扫码后才加载

const t = useSurveyText()
const { checkQuestion, mode } = useRenderContext()

const scanLoaded = ref(false) // 是否已打开过扫码弹窗，打开前不渲染
const scanVisible = ref(false)

const type = computed(() => props.question.type)
const isNumber = computed(() => type.value === SurveyQuestionTypeEnum.INPUT_NUMBER)
const isTextarea = computed(() => type.value === SurveyQuestionTypeEnum.INPUT_TEXTAREA)
const inputAttrs = computed(() => INPUT_ATTRS[type.value] ?? INPUT_ATTRS.input_text)
const placeholder = computed(
  () =>
    toText(getProp(props.question, 'placeholder')) ||
    t(isNumber.value ? 'numberPlaceholder' : inputAttrs.value.placeholder)
)
const unit = computed(() => toText(getProp(props.question, 'unit')))
const min = computed(() => getNumberProp(props.question, 'min') ?? undefined)
const text = computed(() => toText(modelValue.value))
const maxLength = computed(() => getIntProp(props.question, 'maxLength', 0))
const invalid = computed(
  () => props.errors?.some((error) => error.columnKey !== SMS_CODE_COLUMN_KEY) ?? false
)
const smsInvalid = computed(
  () => props.errors?.some((error) => error.columnKey === SMS_CODE_COLUMN_KEY) ?? false
)
const showSmsCode = computed(
  () =>
    !props.child &&
    isSmsVerified(props.question) &&
    (mode.value === 'fill' || mode.value === 'preview')
)
const scannable = computed(
  () =>
    type.value === SurveyQuestionTypeEnum.INPUT_TEXT &&
    getProp(props.question, 'scanEnabled') === true &&
    !props.disabled
)

/** 打开扫码弹窗 */
function handleScan() {
  scanLoaded.value = true
  scanVisible.value = true
}

/** 回填识别结果并立即校验；子表单的子题在翻页或提交时随整题校验 */
function handleScanSuccess(value: string) {
  modelValue.value = value
  if (!props.child) {
    checkQuestion(props.question.key)
  }
}
</script>

<template>
  <AnswerText v-if="readonly" :text="text && unit ? `${text} ${unit}` : text" />
  <NumberField
    v-else-if="isNumber"
    v-model="modelValue"
    class="!w-280px !max-w-full"
    :disabled="disabled"
    :invalid="invalid"
    :min="min"
    :unit="unit"
    :placeholder="placeholder"
    :aria-labelledby="labelId"
  />
  <div v-else>
    <ElInput
      :model-value="text"
      :type="isTextarea ? 'textarea' : 'text'"
      :autosize="isTextarea ? { minRows: 3, maxRows: 10 } : undefined"
      :disabled="disabled"
      :placeholder="placeholder"
      :inputmode="inputAttrs.inputmode"
      :autocomplete="inputAttrs.autocomplete ?? 'off'"
      :aria-labelledby="labelId"
      :aria-invalid="invalid || undefined"
      @update:model-value="modelValue = $event === '' ? undefined : $event"
    >
      <template v-if="scannable" #suffix>
        <ElButton link :title="t('scanTitle')" :aria-label="t('scanTitle')" @click="handleScan">
          <Icon icon="ant-design:scan-outlined" :size="18" />
        </ElButton>
      </template>
    </ElInput>
    <ScanCodeDialog v-if="scanLoaded" v-model="scanVisible" @success="handleScanSuccess" />
    <!-- 只提示字数，不截断输入，避免粘贴的内容被静默丢弃 -->
    <div
      v-if="maxLength > 0 && !disabled"
      class="mt-4px text-right text-12px text-[var(--survey-text-secondary)]"
    >
      {{ getCodePointLength(text) }} / {{ maxLength }}
    </div>
    <OcrButton v-if="!child" :question="question" :label="t('ocrFill')" :disabled="disabled" />
    <SmsCodeField
      v-if="showSmsCode"
      :question="question"
      :mobile="text"
      :disabled="disabled"
      :invalid="smsInvalid"
    />
  </div>
</template>
