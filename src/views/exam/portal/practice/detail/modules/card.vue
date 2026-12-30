<!-- 刷题答题卡：题号、本次结果与图例 -->
<script lang="ts" setup>
import type { ExamPortalPracticeAnswerRespVO } from '@/api/exam/portal/practice'

import { ExamAnswerResultEnum } from '@/utils/constants'

defineOptions({ name: 'ExamPracticeCard' })

const props = defineProps<{
  index: number // 当前位置
  questionIds: number[] // 试题编号列表
  recite: boolean // 是否背题模式；背题时标记已浏览，否则标记判分结果
  results: Record<number, ExamPortalPracticeAnswerRespVO> // 试题编号与判分结果的映射
  summary: string // 本次统计
  viewedIds: number[] // 已浏览的试题编号列表
}>()
const emit = defineEmits<{ select: [index: number] }>()

/** 题号的状态 */
interface CardStatus {
  label: string // 名称
  class: string // 样式
}

const DEFAULT_CLASS =
  'border-[var(--el-border-color)] bg-[var(--el-bg-color)] text-[var(--el-text-color-regular)]' // 未答、未浏览的样式
const UNANSWERED: CardStatus = { label: '未答', class: DEFAULT_CLASS }
const UNVIEWED: CardStatus = { label: '未浏览', class: DEFAULT_CLASS }
const VIEWED: CardStatus = {
  label: '已浏览',
  class:
    'border-[var(--el-color-primary-light-7)] bg-[var(--el-color-primary-light-8)] text-[var(--el-color-primary)]'
}
const RESULT_STATUSES: Record<number, CardStatus> = {
  [ExamAnswerResultEnum.RIGHT]: {
    label: '答对',
    class:
      'border-[var(--el-color-success)] bg-[var(--el-color-success)] text-[var(--el-color-white)]'
  },
  [ExamAnswerResultEnum.PARTIAL]: {
    label: '部分正确',
    class:
      'border-[var(--el-color-warning)] bg-[var(--el-color-warning)] text-[var(--el-color-white)]'
  },
  [ExamAnswerResultEnum.WRONG]: {
    label: '答错',
    class:
      'border-[var(--el-color-danger)] bg-[var(--el-color-danger)] text-[var(--el-color-white)]'
  },
  [ExamAnswerResultEnum.NONE]: {
    label: '待自评',
    class: 'border-[#7089ad] bg-[#7089ad] text-[var(--el-color-white)]'
  }
} // 判分结果与状态的映射

const legends = computed(() =>
  props.recite
    ? [VIEWED, UNVIEWED]
    : [
        RESULT_STATUSES[ExamAnswerResultEnum.RIGHT],
        RESULT_STATUSES[ExamAnswerResultEnum.WRONG],
        RESULT_STATUSES[ExamAnswerResultEnum.PARTIAL],
        RESULT_STATUSES[ExamAnswerResultEnum.NONE],
        UNANSWERED
      ]
)
const items = computed(() => {
  const viewedIds = new Set(props.viewedIds)
  return props.questionIds.map((id) => {
    if (props.recite) {
      return viewedIds.has(id) ? VIEWED : UNVIEWED
    }
    const result = props.results[id]
    return result ? RESULT_STATUSES[result.result] : UNANSWERED
  })
}) // 每个题号的状态
</script>

<template>
  <div>
    <div class="mb-12px">{{ summary }}</div>
    <div class="mb-12px flex flex-wrap gap-12px text-12px text-[var(--el-text-color-secondary)]">
      <span v-for="item in legends" :key="item.label" class="inline-flex items-center gap-4px">
        <i class="h-12px w-12px border rounded-2px border-solid" :class="item.class"></i>
        {{ item.label }}
      </span>
    </div>
    <div class="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-8px">
      <button
        v-for="(item, itemIndex) in items"
        :key="questionIds[itemIndex]"
        type="button"
        class="h-36px cursor-pointer border rounded-4px border-solid outline-none focus-visible:!border-[var(--el-color-primary)] hover:!border-[var(--el-color-primary)]"
        :class="[
          item.class,
          {
            'font-bold !border-[var(--el-color-primary)] shadow-[0_0_0_2px_var(--el-color-primary-light-5)]':
              itemIndex === index
          }
        ]"
        :aria-current="itemIndex === index"
        :aria-label="`第 ${itemIndex + 1} 题，${item.label}`"
        @click="emit('select', itemIndex)"
      >
        {{ itemIndex + 1 }}
      </button>
    </div>
  </div>
</template>
