<!-- AI 会话消息中 ask_question 的提问卡片：待回答时可选择、填写并提交；已回答、已失效时只读 -->
<template>
  <div class="session-ask my-6px rounded-8px px-14px py-12px">
    <div
      v-for="(question, index) in ask.questions"
      :key="index"
      class="session-ask__question"
      :class="{ 'mt-14px': index > 0 }"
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
      </div>
      <!-- 已回答：只读展示回答 -->
      <div v-if="answered" class="text-13px leading-[1.7] text-[var(--el-text-color-regular)]">
        <Icon icon="ep:select" :size="13" class="mr-4px text-[var(--el-color-success)]" />
        {{
          ask.answers?.length
            ? formatAnswer(ask.answers[index]) || '未回答'
            : '回答已提交，详情待同步'
        }}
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
        />
      </template>
    </div>
    <!-- 操作与状态 -->
    <div v-if="!answered" class="mt-12px flex items-center justify-end gap-8px">
      <span v-if="expired" class="text-12px text-[var(--el-text-color-secondary)]">
        该提问已失效，可直接发送新消息
      </span>
      <el-button
        v-else
        type="primary"
        size="small"
        :loading="submitting"
        :disabled="!editable || !completed"
        @click="handleSubmit"
      >
        提交回答
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SessionMessageAsk, SessionMessageAskAnswer } from '@/api/ai1/session/message'

defineOptions({ name: 'AiSessionMessageAsk' })

const props = defineProps<{
  ask: SessionMessageAsk // 提问
  answerable?: boolean // 是否可以回答：所在回复已成功结束、是最新一条，且没有在接收
  expired?: boolean // 是否已失效：所在回复已停止、失败，或之后已有新消息
  submitting?: boolean // 是否正在提交
}>()

const emit = defineEmits<{
  submit: [answers: SessionMessageAskAnswer[]] // 提交回答
}>()

/** 每题的草稿：选中的选项 + 自定义回答 */
const drafts = ref<{ options: string[]; text: string }[]>(
  (props.ask.questions || []).map(() => ({ options: [], text: '' }))
)

/** 是否已提交回答：回答非空，或已有续接消息（回答内容尚未同步） */
const answered = computed(() => !!props.ask.answers?.length || !!props.ask.continuationMessageId)

/** 是否可以编辑 */
const editable = computed(() => !answered.value && !!props.answerable && !props.submitting)

/** 是否每题都已作答：选了选项或填了自定义回答 */
const completed = computed(() =>
  drafts.value.every((draft) => draft.options.length > 0 || !!draft.text.trim())
)

/** 是否选中 */
const isSelected = (index: number, label: string) => drafts.value[index].options.includes(label)

/** 选择选项：单选时替换，再次点击取消；多选时切换 */
const toggleOption = (index: number, label: string, multiSelect: boolean) => {
  const draft = drafts.value[index]
  if (draft.options.includes(label)) {
    draft.options = draft.options.filter((item) => item !== label)
  } else {
    draft.options = multiSelect ? [...draft.options, label] : [label]
  }
}

/** 单题回答的展示文本 */
const formatAnswer = (answer?: SessionMessageAskAnswer) =>
  [...(answer?.options || []), ...(answer?.text ? [answer.text] : [])].join('、')

/** 提交回答 */
const handleSubmit = () => {
  if (!editable.value || !completed.value) {
    return
  }
  emit(
    'submit',
    drafts.value.map((draft) => ({
      options: draft.options.length > 0 ? [...draft.options] : undefined,
      text: draft.text.trim() || undefined
    }))
  )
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
