<!-- 考试卡片：用于我的考试、我的收藏 -->
<script lang="ts" setup>
import type { ExamPortalExamRespVO } from '@/api/exam/portal/exam'

import { DICT_TYPE, ExamFavoriteBizTypeEnum, ExamPortalExamStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { ExamFavoriteButton } from '@/views/exam/portal/favorite/components'

defineOptions({ name: 'ExamPortalExamCard' })

const props = defineProps<{
  exam: ExamPortalExamRespVO // 考试
  now?: number // 当前的服务器时间；不传时不展示倒计时
  readonly?: boolean // 是否只读；只读时不展示开始、继续考试
  showResult?: boolean // 是否展示成绩与考核结果
}>()
const emit = defineEmits<{
  continue: [answerId?: number]
  favorite: []
  start: [examinationId: number]
}>()

const durationText = computed(() =>
  props.exam.durationMinutes > 0 ? `${props.exam.durationMinutes} 分钟` : '不限'
) // 作答限时
const remainingText = computed(() => {
  const count = props.exam.remainingCount
  return count === undefined || count === null ? '不限' : `${count} 次`
}) // 剩余次数
const hasScore = computed(
  () => props.exam.finalScore !== undefined && props.exam.finalScore !== null
) // 是否有已公布的成绩
const canStart = computed(
  () =>
    props.exam.displayStatus === ExamPortalExamStatusEnum.READY ||
    props.exam.displayStatus === ExamPortalExamStatusEnum.RETAKE
) // 是否可以开始考试

/** 格式化倒计时 */
function formatCountdown(time?: Date) {
  const seconds = Math.max(Math.ceil((Number(time ?? 0) - (props.now ?? 0)) / 1000), 0)
  const days = Math.floor(seconds / 86400)
  const clock = [
    Math.floor((seconds % 86400) / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60
  ]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
  return days > 0 ? `${days} 天 ${clock}` : clock
}
</script>

<template>
  <div
    class="flex flex-col border border-[var(--el-border-color-light)] rounded-6px border-solid p-16px"
  >
    <div class="flex items-start gap-8px">
      <div class="min-w-0 flex-1 break-words text-16px font-bold">{{ exam.name }}</div>
      <DictTag
        :type="DICT_TYPE.EXAM_PORTAL_EXAM_STATUS"
        :value="exam.displayStatus"
        class="flex-none"
      />
      <ExamFavoriteButton
        :biz-id="exam.id"
        :biz-type="ExamFavoriteBizTypeEnum.EXAM"
        :favorite="exam.favorite"
        class="flex-none"
        @success="emit('favorite')"
      />
    </div>
    <dl class="mx-0 mb-12px mt-12px grid flex-1 grid-cols-[80px_1fr] gap-x-8px gap-y-6px text-13px">
      <dt class="text-[var(--el-text-color-secondary)]">考试时间</dt>
      <dd class="m-0"
        >{{ formatDateTime(exam.startTime) }} 至 {{ formatDateTime(exam.endTime) }}</dd
      >
      <dt class="text-[var(--el-text-color-secondary)]">作答限时</dt>
      <dd class="m-0">{{ durationText }}</dd>
      <dt class="text-[var(--el-text-color-secondary)]">总分 / 及格</dt>
      <dd class="m-0">{{ exam.fullScore }} / {{ exam.passScore }} 分</dd>
      <dt class="text-[var(--el-text-color-secondary)]">剩余次数</dt>
      <dd class="m-0">{{ remainingText }}</dd>
      <!-- 没有参加考试、待出分时，考核结果为 0，不展示 -->
      <template v-if="showResult && exam.passStatus">
        <dt class="text-[var(--el-text-color-secondary)]">最终成绩</dt>
        <dd class="m-0 flex items-center gap-8px">
          <span v-if="hasScore">{{ exam.finalScore }} 分</span>
          <DictTag :type="DICT_TYPE.EXAM_PASS_STATUS" :value="exam.passStatus" />
        </dd>
      </template>
    </dl>
    <div class="mb-12px text-12px text-[var(--el-text-color-secondary)]">
      {{ exam.attemptUserCount ?? 0 }} 人参考 · {{ exam.favoriteCount ?? 0 }} 人收藏
    </div>
    <div class="flex gap-8px">
      <template v-if="!readonly">
        <ElButton
          v-if="exam.displayStatus === ExamPortalExamStatusEnum.ANSWERING"
          class="flex-1"
          type="danger"
          @click="emit('continue', exam.answeringAnswerId)"
        >
          继续考试
          <template v-if="now">（剩余 {{ formatCountdown(exam.deadlineTime) }}）</template>
        </ElButton>
        <ElButton
          v-else-if="exam.displayStatus === ExamPortalExamStatusEnum.NOT_STARTED"
          class="flex-1"
          disabled
        >
          {{ now ? `距开考 ${formatCountdown(exam.startTime)}` : '未开始' }}
        </ElButton>
        <ElButton
          v-else-if="canStart"
          class="flex-1"
          type="primary"
          @click="emit('start', exam.id)"
        >
          {{ exam.displayStatus === ExamPortalExamStatusEnum.RETAKE ? '补考' : '开始考试' }}
        </ElButton>
      </template>
      <slot></slot>
    </div>
  </div>
</template>
