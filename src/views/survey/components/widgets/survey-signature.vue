<!-- 手写签名：在弹窗中书写，保存为图片 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { toText } from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import { useFileSaver } from './controls/local-file'

defineOptions({ name: 'SurveySignature' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const SignaturePad = defineAsyncComponent(() => import('./controls/signature-pad.vue'))

const t = useSurveyText()
const context = useRenderContext()
const { compact, popupContainer } = context
const { saveFile, getFileUrl } = useFileSaver(context)

const dialogVisible = ref(false)
const saving = ref(false)
const failure = ref('') // 保存失败的原因

const url = computed(() => toText(modelValue.value))
const invalid = computed(() => (props.errors?.length ?? 0) > 0)

/** 打开签名板 */
function handleOpen() {
  failure.value = ''
  dialogVisible.value = true
}

/** 保存签名 */
async function handleConfirm(file: File) {
  saving.value = true
  failure.value = ''
  try {
    const answer = await saveFile(props.question.key, file)
    modelValue.value = answer.url
    dialogVisible.value = false
  } catch (error) {
    failure.value = (error instanceof Error && error.message) || t('signatureFailed')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AnswerText v-if="readonly && !url" />
  <div v-else class="survey-signature">
    <img v-if="url" class="survey-signature__image" :src="getFileUrl(url)" :alt="t('signature')" />
    <div v-if="!readonly" class="survey-signature__actions">
      <button
        type="button"
        class="survey-signature__button"
        :disabled="disabled"
        :aria-invalid="invalid || undefined"
        @click="handleOpen"
      >
        {{ url ? t('signatureAgain') : t('signatureStart') }}
      </button>
      <button
        v-if="url"
        type="button"
        class="survey-signature__button"
        :disabled="disabled"
        @click="modelValue = undefined"
      >
        {{ t('clear') }}
      </button>
    </div>
    <ElDialog
      v-model="dialogVisible"
      :title="t('signatureTitle')"
      width="640px"
      class="survey-signature-dialog"
      :append-to="popupContainer ?? 'body'"
      append-to-body
      :fullscreen="compact"
      :close-on-click-modal="false"
      :close-on-press-escape="!saving"
      :show-close="!saving"
      destroy-on-close
    >
      <div v-if="failure" class="survey-signature__error" role="alert">{{ failure }}</div>
      <SignaturePad :saving="saving" @cancel="dialogVisible = false" @confirm="handleConfirm" />
    </ElDialog>
  </div>
</template>

<style lang="scss" scoped>
.survey-signature {
  &__image {
    display: block;
    height: 100px;
    max-width: 100%;
    margin-bottom: 8px;
    background: #fff;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    object-fit: contain;
  }

  &__actions {
    display: flex;
    gap: 8px;
  }

  &__button {
    height: 44px;
    min-width: 120px;
    padding: 0 16px;
    font-size: 14px;
    color: var(--survey-text);
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--survey-border);
    border-radius: 6px;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    &:focus-visible {
      outline: 2px solid var(--survey-primary);
    }
  }

  &__error {
    margin-bottom: 8px;
    color: var(--el-color-danger);
  }
}
</style>
