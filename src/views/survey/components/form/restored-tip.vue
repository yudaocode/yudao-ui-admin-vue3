<!-- 恢复草稿或回填上次答卷后的提示 -->
<script lang="ts" setup>
import type { SurveyTextKey } from '@/views/survey/utils/fill-i18n'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { confirmByText } from './confirm'

defineOptions({ name: 'SurveyRestoredTip' })

const props = defineProps<{
  source?: string // 恢复来源：cloud 云端草稿，last_answer 上次答卷，其它为本机草稿
}>()

const emit = defineEmits<{ close: []; restart: [] }>()

const SOURCE_TEXTS: Record<string, SurveyTextKey> = {
  cloud: 'restoredCloud',
  last_answer: 'restoredLastAnswer'
}

const t = useSurveyText()

const text = computed(() => t(SOURCE_TEXTS[props.source ?? ''] ?? 'restoredLocal'))

/** 清空已填内容，重新填写 */
async function handleRestart() {
  try {
    await confirmByText(t, t('restartConfirm'))
  } catch {
    return
  }
  emit('restart')
}
</script>

<template>
  <div class="restored-tip" role="status">
    <span class="restored-tip__text">{{ text }}</span>
    <ElButton link type="primary" @click="handleRestart">{{ t('restart') }}</ElButton>
    <ElButton link @click="emit('close')">{{ t('gotIt') }}</ElButton>
  </div>
</template>

<style lang="scss" scoped>
.restored-tip {
  display: flex;
  max-width: 800px;
  padding: 8px 16px;
  margin: 0 auto;
  font-size: 13px;
  color: var(--survey-text);
  background: var(--survey-surface);
  border-bottom: 1px solid var(--survey-border);
  box-sizing: border-box;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 12px;

  &__text {
    min-width: 200px;
    flex: 1;
  }

  .el-button + .el-button {
    margin-left: 0;
  }
}
</style>
