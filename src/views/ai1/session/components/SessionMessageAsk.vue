<!-- AI 会话消息中 ask_question 的提问卡片：待回答时逐题选择、填写或跳过后一次提交；已回答、已失效时只读概览 -->
<template>
  <div class="session-ask my-6px rounded-8px px-14px py-12px">
    <!-- 已回答：统计 -->
    <div v-if="ask.answers?.length" class="mb-8px text-12px text-[var(--el-text-color-secondary)]">
      提问 · {{ answeredCount }}/{{ total }} 已回答
    </div>
    <!-- 待回答时一次只显示一题（草稿都保留）；其它状态显示全部 -->
    <div
      v-for="(question, index) in ask.questions"
      v-show="!paged || index === current"
      :key="index"
      class="session-ask__question"
      :class="{ 'mt-14px': !paged && index > 0 }"
    >
      <div class="mb-8px flex items-start gap-6px text-14px leading-[1.6]">
        <el-tag v-if="question.header" size="small" type="info" class="flex-shrink-0">
          {{ question.header }}
        </el-tag>
        <span class="text-[var(--el-text-color-primary)]">{{ question.question }}</span>
        <span
          v-if="question.multiSelect"
          class="flex-shrink-0 text-12px text-[var(--el-text-color-secondary)]"
        >
          （可多选）
        </span>
        <el-tag
          v-if="paged && drafts[index].skipped"
          size="small"
          type="info"
          class="flex-shrink-0"
        >
          已跳过
        </el-tag>
      </div>
      <!-- 已回答：按题序展示回答，跳过的题为未回答 -->
      <div
        v-if="answered && !getAnswerText(index)"
        class="flex items-center text-13px leading-[1.7] text-[var(--el-text-color-secondary)]"
      >
        <Icon icon="ep:remove" :size="13" class="mr-4px" />
        {{ ask.answers?.length ? '未回答' : '回答已提交，详情待同步' }}
      </div>
      <div v-else-if="answered" class="text-13px leading-[1.7] text-[var(--el-text-color-regular)]">
        <Icon icon="ep:select" :size="13" class="mr-4px text-[var(--el-color-success)]" />
        {{ getAnswerText(index) }}
      </div>
      <!-- 待回答：选项 + 自定义回答 -->
      <template v-else>
        <div class="flex flex-col gap-6px">
          <button
            v-for="option in question.options"
            :key="option.label"
            type="button"
            class="session-ask__option"
            :class="{ 'is-selected': isSelected(index, option.label) }"
            :disabled="!editable"
            :aria-pressed="isSelected(index, option.label)"
            @click="toggleOption(index, option.label, !!question.multiSelect)"
          >
            <span class="text-13px text-[var(--el-text-color-primary)]">{{ option.label }}</span>
            <span
              v-if="option.description"
              class="text-12px leading-[1.6] text-[var(--el-text-color-secondary)]"
            >
              {{ option.description }}
            </span>
          </button>
        </div>
        <el-input
          v-model="drafts[index].text"
          class="mt-6px"
          size="small"
          maxlength="1000"
          placeholder="其他：输入你的回答"
          :disabled="!editable"
          @input="drafts[index].skipped = false"
        />
      </template>
    </div>
    <!-- 已失效 -->
    <div
      v-if="!answered && expired"
      class="mt-12px text-right text-12px text-[var(--el-text-color-secondary)]"
    >
      该提问已失效
    </div>
    <!-- 待回答：左侧翻题，右侧跳过、下一题、提交回答 -->
    <div v-else-if="paged" class="mt-12px flex items-center gap-8px">
      <div v-if="total > 1" class="flex items-center gap-4px">
        <el-button
          size="small"
          text
          :disabled="current === 0"
          aria-label="上一题"
          @click="current--"
        >
          <Icon icon="ep:arrow-left" :size="14" />
        </el-button>
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          {{ current + 1 }}/{{ total }}
        </span>
        <el-button size="small" text :disabled="isLast" aria-label="下一题" @click="current++">
          <Icon icon="ep:arrow-right" :size="14" />
        </el-button>
      </div>
      <div class="ml-auto flex items-center">
        <el-button size="small" :disabled="!editable" @click="handleSkip">跳过</el-button>
        <el-button
          v-if="!isLast"
          type="primary"
          size="small"
          :disabled="!editable || !isHandled(current)"
          @click="current++"
        >
          下一题
        </el-button>
        <el-button
          v-else
          type="primary"
          size="small"
          :loading="submitting"
          :disabled="!editable || !isHandled(current)"
          @click="handleSubmit"
        >
          提交回答
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AiSessionMessageAnswerReqVO, SessionMessageAsk } from '@/api/ai1/session/message'

defineOptions({ name: 'AiSessionMessageAsk' })

const props = defineProps<{
  ask: SessionMessageAsk // 提问
  answerable?: boolean // 是否可以回答：所在回复已成功结束、是最新一条，且没有在接收
  expired?: boolean // 是否已失效：所在回复已停止、失败，或之后已有新消息
  submitting?: boolean // 是否正在提交
}>()

const emit = defineEmits<{
  submit: [answers: AiSessionMessageAnswerReqVO['answers']] // 提交回答：每题为回答或明确跳过
}>()

/** 每题的草稿：选中的选项 + 自定义回答 + 是否明确跳过 */
const drafts = ref<{ options: string[]; text: string; skipped: boolean }[]>(
  (props.ask.questions || []).map(() => ({ options: [], text: '', skipped: false }))
)

const current = ref(0) // 当前显示的题目下标

/** 题目数 */
const total = computed(() => props.ask.questions?.length || 0)

/** 是否最后一题 */
const isLast = computed(() => current.value >= total.value - 1)

/** 是否已提交：回答非空，或已有续接消息（回答内容尚未同步） */
const answered = computed(() => !!props.ask.answers?.length || !!props.ask.continuationMessageId)

/** 已回答的题数：跳过的题不计 */
const answeredCount = computed(
  () => props.ask.questions?.filter((_, index) => !!getAnswerText(index)).length || 0
)

/** 是否逐题显示：待回答且没有失效 */
const paged = computed(() => !answered.value && !props.expired)

/** 是否可以编辑 */
const editable = computed(() => !answered.value && !!props.answerable && !props.submitting)

/** 单题是否已作答：选了选项或填了自定义回答 */
const isCompleted = (index: number) => {
  const draft = drafts.value[index]
  return !!draft && (draft.options.length > 0 || !!draft.text.trim())
}

/** 单题是否已处理：已作答或明确跳过 */
const isHandled = (index: number) => isCompleted(index) || !!drafts.value[index]?.skipped

/** 是否选中 */
const isSelected = (index: number, label: string) => drafts.value[index].options.includes(label)

/** 选择选项：单选时替换，再次点击取消；多选时切换 */
const toggleOption = (index: number, label: string, multiSelect: boolean) => {
  const draft = drafts.value[index]
  draft.skipped = false
  if (draft.options.includes(label)) {
    draft.options = draft.options.filter((item) => item !== label)
  } else {
    draft.options = multiSelect ? [...draft.options, label] : [label]
  }
}

/** 已提交的单题回答文本：跳过、没有回答时为空串 */
const getAnswerText = (index: number) => {
  const answer = props.ask.answers?.[index]
  return answer?.skipped
    ? ''
    : [...(answer?.options || []), ...(answer?.text ? [answer.text] : [])].join('、')
}

/** 提交回答：仍有未处理的题目时，翻到第一道 */
const handleSubmit = () => {
  if (!editable.value) {
    return
  }
  const unhandled = drafts.value.findIndex((_, index) => !isHandled(index))
  if (unhandled >= 0) {
    current.value = unhandled
    return
  }
  emit(
    'submit',
    drafts.value.map((draft) =>
      draft.skipped
        ? { skipped: true }
        : {
            options: draft.options.length > 0 ? [...draft.options] : undefined,
            text: draft.text.trim() || undefined
          }
    )
  )
}

/** 跳过当前题：只标记、清空本题草稿，不提交；不是最后一题时翻到下一题 */
const handleSkip = () => {
  if (!editable.value) {
    return
  }
  drafts.value[current.value] = { options: [], text: '', skipped: true }
  if (!isLast.value) {
    current.value++
  }
}
</script>

<style scoped lang="scss">
.session-ask {
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
}

.session-ask__option {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  padding: 6px 10px;
  text-align: left;
  cursor: pointer;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
  transition: border-color 0.2s;

  &:hover:not(:disabled) {
    border-color: var(--el-color-primary-light-5);
  }

  &.is-selected {
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
}
</style>
