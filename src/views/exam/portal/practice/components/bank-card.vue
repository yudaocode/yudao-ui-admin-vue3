<!-- 刷题题库卡片：用于我的练习、我的收藏 -->
<script lang="ts" setup>
import type { ExamPortalPracticeBankRespVO } from '@/api/exam/portal/practice'

import { DICT_TYPE, ExamFavoriteBizTypeEnum, ExamPracticeModeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamFavoriteButton } from '@/views/exam/portal/favorite/components'

import DocumentModal from './document-modal.vue'

defineOptions({ name: 'ExamPortalPracticeBankCard' })

defineProps<{
  bank: ExamPortalPracticeBankRespVO // 题库
}>()
const emit = defineEmits<{ favorite: [] }>()

const message = useMessage() // 消息弹窗
const router = useRouter()

const documentModalRef = ref<InstanceType<typeof DocumentModal>>()

/** 开始刷题 */
function handleStart(mode: number, bankId: number, restart = false) {
  void router.push({
    name: 'ExamPortalPracticeDetail',
    query: { id: bankId, mode },
    // 刷题页只使用一次；刷新页面时不再重新开始
    state: { practiceStart: restart ? 'restart' : 'new' }
  })
}

/** 从第 1 题重新开始 */
async function handleRestart(bankId: number) {
  try {
    // 二次确认
    await message.confirm('是否从第 1 题重新开始？已有的刷题记录和错题会保留。')
  } catch {
    return
  }
  handleStart(ExamPracticeModeEnum.ORDER, bankId, true)
}

/** 查询题型的试题数 */
function getTypeCounts(bank: ExamPortalPracticeBankRespVO) {
  return getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)
    .map((dict) => ({
      label: dict.label,
      count: bank.typeCounts[dict.value] ?? 0
    }))
    .filter((item) => item.count > 0)
}

/** 查询未练过的试题数 */
function getUnpracticedCount(bank: ExamPortalPracticeBankRespVO) {
  return Math.max(bank.questionCount - bank.practicedCount, 0)
}

/** 查询练习进度 */
function getPercentage(bank: ExamPortalPracticeBankRespVO) {
  return bank.questionCount > 0
    ? Math.min(Math.round((bank.practicedCount / bank.questionCount) * 100), 100)
    : 0
}
</script>

<template>
  <div
    class="flex max-w-460px flex-col rounded-6px border border-solid border-[var(--el-border-color-light)] p-16px"
  >
    <div class="flex items-start gap-8px">
      <div class="min-w-0 flex-1 break-words text-16px font-bold">{{ bank.name }}</div>
      <ElTag class="flex-none" :type="bank.allDept ? 'success' : 'info'">
        {{ bank.allDept ? '全员' : '指定范围' }}
      </ElTag>
      <ExamFavoriteButton
        :biz-id="bank.id"
        :biz-type="ExamFavoriteBizTypeEnum.BANK"
        :favorite="bank.favorite"
        class="flex-none"
        @success="emit('favorite')"
      />
    </div>
    <div class="mt-8px flex flex-1 flex-wrap content-start gap-6px">
      <span class="mr-4px">共 {{ bank.questionCount }} 题</span>
      <ElTag v-for="item in getTypeCounts(bank)" :key="item.label" size="small" type="info">
        {{ item.label }} {{ item.count }}
      </ElTag>
    </div>
    <div class="mt-12px flex justify-between text-13px">
      <span>已练 {{ bank.practicedCount }} / {{ bank.questionCount }} 题</span>
      <span v-if="bank.rightRate !== undefined && bank.rightRate !== null">
        正确率 {{ bank.rightRate }}%
      </span>
    </div>
    <ElProgress :percentage="getPercentage(bank)" :show-text="false" class="my-8px" />
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      {{ bank.practiceUserCount }} 人练过 · {{ bank.favoriteCount }} 人收藏
    </div>
    <div class="mt-12px flex flex-wrap gap-8px">
      <ElButton
        :disabled="bank.questionCount === 0"
        size="small"
        type="primary"
        @click="handleStart(ExamPracticeModeEnum.ORDER, bank.id)"
      >
        {{ bank.practicedCount > 0 ? '继续练习' : '顺序练习' }}
      </ElButton>
      <ElButton
        v-if="bank.practicedCount > 0"
        class="!ml-0"
        size="small"
        @click="handleRestart(bank.id)"
      >
        重新开始
      </ElButton>
      <ElButton
        :disabled="bank.questionCount === 0"
        class="!ml-0"
        size="small"
        @click="handleStart(ExamPracticeModeEnum.RANDOM, bank.id)"
      >
        随机练习
      </ElButton>
      <ElButton
        :disabled="bank.questionCount === 0"
        class="!ml-0"
        size="small"
        @click="handleStart(ExamPracticeModeEnum.RECITE, bank.id)"
      >
        背题模式
      </ElButton>
      <ElButton
        :disabled="getUnpracticedCount(bank) === 0"
        class="!ml-0"
        plain
        size="small"
        type="primary"
        @click="handleStart(ExamPracticeModeEnum.UNPRACTICED, bank.id)"
      >
        未练专项（{{ getUnpracticedCount(bank) }}）
      </ElButton>
      <ElButton
        :disabled="bank.wrongCount === 0"
        class="!ml-0"
        plain
        size="small"
        type="danger"
        @click="handleStart(ExamPracticeModeEnum.WRONG, bank.id)"
      >
        错题重练（{{ bank.wrongCount }}）
      </ElButton>
      <ElButton
        :disabled="!bank.favoriteQuestionCount"
        class="!ml-0"
        plain
        size="small"
        type="warning"
        @click="handleStart(ExamPracticeModeEnum.FAVORITE, bank.id)"
      >
        收藏专项（{{ bank.favoriteQuestionCount ?? 0 }}）
      </ElButton>
      <ElButton
        v-if="bank.documentCount > 0"
        class="!ml-0"
        size="small"
        @click="documentModalRef?.open(bank.id)"
      >
        参考资料({{ bank.documentCount }})
      </ElButton>
    </div>

    <!-- 参考资料弹窗 -->
    <DocumentModal ref="documentModalRef" />
  </div>
</template>
