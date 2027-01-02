<!-- 提交后生成的编号，支持一键复制 -->
<script lang="ts" setup>
import type { SurveySubmitRespVO } from '@/api/survey/types'

import { useClipboard } from '@/hooks/web/useClipboard'
import { toPlainText } from '@/utils'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyGeneratedCodes' })

defineProps<{
  codes: NonNullable<SurveySubmitRespVO['generatedCodes']> // 各随机编号题生成的编号
}>()

const t = useSurveyText()
const message = useMessage()
const { copy } = useClipboard()

/** 复制编号 */
async function handleCopy(code: string) {
  if (await copy(code)) {
    message.success(t('copySuccess'))
  } else {
    message.error(t('copyFailed'))
  }
}
</script>

<template>
  <div class="generated-codes">
    <div v-for="item in codes" :key="item.questionKey" class="generated-codes__item">
      <div class="generated-codes__title">{{ toPlainText(item.title) || t('generatedCode') }}</div>
      <div class="generated-codes__code">{{ item.code }}</div>
      <ElButton type="primary" plain @click="handleCopy(item.code)">
        <Icon icon="ep:copy-document" class="mr-5px" />
        {{ t('copyGeneratedCode') }}
      </ElButton>
    </div>
    <div class="generated-codes__tip">{{ t('generatedCodeTip') }}</div>
  </div>
</template>

<style lang="scss" scoped>
.generated-codes {
  margin-top: 24px;

  &__item {
    padding: 16px;
    margin-bottom: 12px;
    border: 1px solid var(--survey-primary);
    border-radius: 8px;
    break-inside: avoid;
  }

  &__title {
    font-size: 13px;
    color: var(--survey-text-secondary);
    overflow-wrap: anywhere;
  }

  &__code {
    margin: 8px 0 12px;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--survey-primary);
    overflow-wrap: anywhere;
    user-select: all;
  }

  &__tip {
    font-size: 13px;
    color: var(--survey-text-secondary);
  }
}
</style>
