<!-- 答题卡：按题号导航，展示各题的作答状态；空间足够时固定在问卷右侧，否则吸附在问卷顶部 -->
<script lang="ts" setup>
import type { SurveyAnswerSheetItem } from './types'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyAnswerSheet' })

const props = defineProps<{
  items: SurveyAnswerSheetItem[] // 可作答的题目
  currentKey?: string // 当前题目
  side?: boolean // 是否固定在问卷右侧，此时始终展开
  compact?: boolean // 是否窄屏布局
  disabled?: boolean // 是否禁止切换题目
}>()

const emit = defineEmits<{ select: [questionKey: string] }>()

const ANSWERED_CLASS =
  'border-[var(--survey-primary)] bg-[var(--survey-primary)] text-[var(--survey-on-primary)]'
const UNANSWERED_CLASS =
  'border-[var(--survey-border)] bg-[var(--el-fill-color-light)] text-[var(--survey-text)]'
const CURRENT_CLASS = 'shadow-[0_0_0_2px_var(--survey-surface),0_0_0_4px_var(--survey-primary)]' // 外框与填充之间留空隙，已作答时也能分辨

const t = useSurveyText()

const expanded = ref(false)
const legends = computed(() => [
  { label: t('answered'), class: ANSWERED_CLASS },
  { label: t('currentQuestion'), class: `${UNANSWERED_CLASS} ${CURRENT_CLASS}` },
  { label: t('requiredUnanswered'), class: UNANSWERED_CLASS, missing: true },
  { label: t('unanswered'), class: UNANSWERED_CLASS }
]) // 图例
const answeredCount = computed(() => props.items.filter((item) => item.answered).length)

/** 获取题号按钮的朗读文案 */
function getItemLabel({ answered, missing, number, title }: SurveyAnswerSheetItem): string {
  const states = [
    answered ? t('answered') : t('unanswered'),
    missing ? t('requiredUnanswered') : ''
  ].filter(Boolean)
  return t('sheetItem', { number, title, states: states.join(t('comma')) })
}

/** 选择题目；吸附在顶部时收起，避免遮挡题目 */
function handleSelect(questionKey: string) {
  expanded.value = false
  emit('select', questionKey)
}
</script>

<template>
  <nav
    :aria-label="t('answerSheet')"
    class="sticky box-border bg-[var(--survey-surface)] text-13px text-[var(--survey-text)] leading-20px print:hidden"
    :class="
      side
        ? 'top-[calc(var(--survey-sticky-top,0px)+24px)] rounded-8px p-16px'
        : [
            'top-[var(--survey-sticky-top,0px)] z-9 border-0 border-b border-[var(--survey-border)] border-solid py-6px',
            compact ? 'px-16px' : 'px-40px'
          ]
    "
  >
    <div v-if="side" class="mb-12px flex items-center justify-between">
      <span class="text-14px font-600">{{ t('answerSheet') }}</span>
      <span class="text-[var(--survey-text-secondary)]">
        {{ answeredCount }} / {{ items.length }}
      </span>
    </div>
    <button
      v-else
      type="button"
      class="h-32px w-full flex cursor-pointer items-center gap-8px border-0 bg-transparent p-0 text-13px text-[var(--survey-text)]"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <Icon icon="ep:grid" :size="14" />
      <span class="text-14px font-600">{{ t('answerSheet') }}</span>
      <span class="text-[var(--survey-text-secondary)]">
        {{ t('answeredCount', { count: answeredCount, total: items.length }) }}
      </span>
      <span class="ml-auto text-[var(--survey-text-secondary)]">
        {{ expanded ? t('collapse') : t('expand') }}
      </span>
      <Icon :icon="expanded ? 'ep:arrow-up' : 'ep:arrow-down'" :size="12" />
    </button>
    <template v-if="side || expanded">
      <div
        class="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-10px overflow-y-auto p-5px"
        :class="side ? 'max-h-[60vh]' : 'max-h-[40vh]'"
      >
        <button
          v-for="item in items"
          :key="item.key"
          type="button"
          class="relative h-36px cursor-pointer border rounded-6px border-solid p-0 text-13px tabular-nums disabled:cursor-not-allowed"
          :class="[
            item.answered ? ANSWERED_CLASS : UNANSWERED_CLASS,
            item.key === currentKey ? CURRENT_CLASS : ''
          ]"
          :aria-label="getItemLabel(item)"
          :aria-current="item.key === currentKey || undefined"
          :title="item.title"
          :disabled="disabled"
          @click="handleSelect(item.key)"
        >
          {{ item.number }}
          <span
            v-if="item.missing"
            class="absolute h-8px w-8px rounded-full bg-[var(--el-color-danger)] -right-3px -top-3px"
          ></span>
        </button>
      </div>
      <div
        class="mt-8px flex flex-wrap gap-x-16px gap-y-6px px-5px pb-4px text-12px text-[var(--survey-text-secondary)]"
        aria-hidden="true"
      >
        <span v-for="item in legends" :key="item.label" class="flex items-center gap-8px">
          <span
            class="relative box-border h-12px w-12px border rounded-3px border-solid"
            :class="item.class"
          >
            <span
              v-if="item.missing"
              class="absolute h-6px w-6px rounded-full bg-[var(--el-color-danger)] -right-3px -top-3px"
            ></span>
          </span>
          {{ item.label }}
        </span>
      </div>
    </template>
  </nav>
</template>
