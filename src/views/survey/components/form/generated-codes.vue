<!-- 提交后生成的编号，支持一键复制 -->
<script lang="ts" setup>
import type { SurveySubmitRespVO } from '@/api/survey/types'

import { useClipboard } from '@/hooks/web/useClipboard'
import { toPlainText } from '@/utils'

defineOptions({ name: 'SurveyGeneratedCodes' })

defineProps<{
  codes: NonNullable<SurveySubmitRespVO['generatedCodes']> // 各随机编号题生成的编号
}>()

const message = useMessage()
const { copy } = useClipboard()

/** 复制编号 */
async function handleCopy(code: string) {
  if (await copy(code)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}
</script>

<template>
  <div class="generated-codes">
    <div v-for="item in codes" :key="item.questionKey" class="generated-codes__item">
      <div class="generated-codes__title">{{ toPlainText(item.title) || '编号' }}</div>
      <div class="generated-codes__code">{{ item.code }}</div>
      <ElButton type="primary" plain @click="handleCopy(item.code)">
        <Icon icon="ep:copy-document" class="mr-5px" />
        复制编号
      </ElButton>
    </div>
    <div class="generated-codes__tip">请妥善保存编号，便于后续查询或核对</div>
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
