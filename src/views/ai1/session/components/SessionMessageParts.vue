<!-- AI 会话助手消息的片段渲染：text / reasoning / tool / notice；思考、工具为次要信息，正文为主 -->
<template>
  <div class="session-parts min-w-0 flex flex-col gap-4px">
    <template v-for="part in parts" :key="part.id">
      <!-- 思考过程 -->
      <SessionMessageReasoning
        v-if="part.type === AiSessionMessagePartTypeEnum.REASONING"
        :reasoning="part.text"
        :active="generating && isLastPart(part)"
      />
      <!-- 向用户提问：ask_question 登记成功的片段；工具调用确认由下面的工具调用展示 -->
      <SessionMessageAsk
        v-else-if="
          part.type === AiSessionMessagePartTypeEnum.TOOL &&
          part.toolCall?.ask &&
          !part.toolCall.ask.confirm
        "
        :ask="part.toolCall.ask"
        :answerable="answerable"
        :expired="askExpired"
        :submitting="submitting"
        @submit="(answers) => emit('answer', part.toolCall!.ask!, answers)"
      />
      <!-- 任务进度：只在最新一份清单的位置展示，之前的清单已被覆盖 -->
      <template v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall?.todos">
        <SessionMessageTodo v-if="part === latestTodoPart" :todos="part.toolCall.todos" />
      </template>
      <!-- 子 Agent：call_agent 的调用、后台子 Agent 的结束通知 -->
      <SessionMessageSubAgent
        v-else-if="
          part.type === AiSessionMessagePartTypeEnum.TOOL &&
          part.toolCall?.name === AI_SUB_AGENT_TOOL_NAME
        "
        :tool-call="part.toolCall"
      />
      <SessionMessageSubAgent
        v-else-if="part.type === AiSessionMessagePartTypeEnum.NOTICE && part.notice"
        :notice="part.notice"
      />
      <!-- 工具调用 -->
      <SessionMessageTool
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TOOL && part.toolCall"
        :tool-call="part.toolCall"
        :confirmable="toolConfirmable && answerable"
        :confirm-expired="askExpired"
        :confirming="confirmingPartId === part.id || (submitting && !!part.toolCall.ask?.confirm)"
        @confirm="(approved) => emit('confirm-tool', part, approved)"
      />
      <!-- 正文 -->
      <MarkdownView
        v-else-if="part.type === AiSessionMessagePartTypeEnum.TEXT && part.text"
        :content="part.text"
        class="session-markdown"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import MarkdownView from '@/components/MarkdownView/index.vue'
import type {
  SessionMessageAsk as SessionMessageAskType,
  SessionMessageAskAnswer,
  SessionMessagePart
} from '@/api/ai1/session/message'
import { AI_SUB_AGENT_TOOL_NAME, AiSessionMessagePartTypeEnum } from '@/views/ai1/utils/constants'
import SessionMessageAsk from './SessionMessageAsk.vue'
import SessionMessageReasoning from './SessionMessageReasoning.vue'
import SessionMessageSubAgent from './SessionMessageSubAgent.vue'
import SessionMessageTodo from './SessionMessageTodo.vue'
import SessionMessageTool from './SessionMessageTool.vue'

defineOptions({ name: 'AiSessionMessageParts' })

const props = defineProps<{
  parts: SessionMessagePart[] // 消息片段
  generating?: boolean // 是否生成中，生成中时最后一个思考块展开
  answerable?: boolean // 提问是否可以回答
  askExpired?: boolean // 提问是否已失效
  submitting?: boolean // 回答是否正在提交
  toolConfirmable?: boolean // 待确认的工具调用是否可以在这里允许、拒绝；还需所在回复可以回答（answerable）
  confirmingPartId?: string // 正在提交确认的片段编号
}>()

const emit = defineEmits<{
  answer: [ask: SessionMessageAskType, answers: SessionMessageAskAnswer[]] // 回答提问
  'confirm-tool': [part: SessionMessagePart, approved: boolean] // 允许、拒绝待确认的工具调用
}>()

/** 是否最后一个片段 */
const isLastPart = (part: SessionMessagePart) => props.parts[props.parts.length - 1] === part

/** 最新一份任务清单所在的片段 */
const latestTodoPart = computed(() =>
  [...props.parts].reverse().find((part) => part.toolCall?.todos)
)
</script>

<style scoped lang="scss">
/* 思考、工具的标题行：弱化为次要文字，文字与正文左对齐 */
.session-parts :deep(.session-process-toggle) {
  max-width: 100%;
  padding: 4px 6px;
  margin-left: -6px;
  font-size: 13px;

  > span {
    min-width: 0;
  }
}

/* 思考、工具的展开内容：左侧细线，与正文区分 */
.session-parts :deep(.session-process-detail) {
  padding-left: 12px;
  margin: 4px 0 6px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
  border-left: 2px solid var(--el-border-color-lighter);
}

/* 正文：沿用 MarkdownView 的渲染，按会话阅读列收紧字号、间距，颜色跟随主题 */
.session-markdown {
  font-family: inherit;
  font-size: 14px;
  line-height: 1.75;
  color: var(--el-text-color-primary);
  overflow-wrap: anywhere;

  > :deep(:first-child) {
    margin-top: 0;
  }

  > :deep(:last-child) {
    margin-bottom: 0;
  }

  :deep(p) {
    margin-bottom: 10px;
  }

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin: 18px 0 8px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--el-text-color-primary);
  }

  :deep(h1) {
    font-size: 18px;
  }

  :deep(h2) {
    font-size: 16px;
  }

  :deep(ul),
  :deep(ol) {
    margin-bottom: 10px;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
  }

  :deep(li) {
    margin: 4px 0 4px 20px;
    font-size: inherit;
    line-height: inherit;
    color: inherit;
  }

  :deep(ul > li) {
    list-style: disc;
  }

  :deep(ol > li) {
    list-style: decimal;
  }

  :deep(ul ul > li) {
    list-style: circle;
  }

  :deep(a) {
    color: var(--el-color-primary);
  }

  :deep(img) {
    max-width: 100%;
  }

  :deep(blockquote) {
    padding-left: 12px;
    margin: 8px 0;
    color: var(--el-text-color-secondary);
    border-left: 3px solid var(--el-border-color);
  }

  /* 行内代码 */
  :deep(:not(pre) > code) {
    padding: 1px 5px;
    font-size: 0.9em;
    background: var(--el-fill-color);
    border-radius: 4px;
  }

  /* 代码块：不超出阅读列，过长时在块内横向滚动 */
  :deep(pre) {
    max-width: 100%;
    margin: 8px 0 10px;
    overflow-x: auto;
  }

  :deep(code.hljs) {
    width: auto;
    padding: 32px 14px 12px;
    margin-bottom: 0;
    overflow-x: auto;
    font-size: 13px;
    line-height: 1.6;
  }

  /* 表格：单元格留白与分隔线，长表在本列内横向滚动 */
  :deep(table) {
    display: block;
    max-width: 100%;
    margin: 8px 0 10px;
    overflow-x: auto;
    font-size: 13px;
    border-collapse: collapse;
  }

  :deep(th),
  :deep(td) {
    padding: 6px 12px;
    text-align: left;
    white-space: nowrap;
    border: 1px solid var(--el-border-color-lighter);
  }

  :deep(th) {
    font-weight: 600;
    background: var(--el-fill-color-light);
  }
}
</style>
