<!-- AI 会话的输入区：消息输入、会话模型、思考档位、联网搜索、附件、发送 / 停止 -->
<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { AiModelTypeEnum } from '@/utils/constants'
import { getReasoningLevelLabel } from '@/views/ai1/utils'
import { ModelSelect } from '@/views/ai1/model/components'

import SessionFileUpload from './file-upload.vue'

defineOptions({ name: 'AiSessionMessageInput' })

const props = defineProps<{
  disabled?: boolean // 是否禁用：没有可用的 Agent
  streaming?: boolean // 是否正在接收：接收中展示停止按钮，不可发送
  stopRequested?: boolean // 是否已点击停止，等待服务端终态
  compacting?: boolean // 是否正在整理上下文：仍可点停止，整理结束后才生效
  webSearchEnabled?: boolean // Agent 是否开启联网搜索
  reasoningLevels: string[] // 生效模型可选的思考档位，为空时不展示
  modelId?: number // 会话模型，为空时使用 Agent 的默认模型
  remote?: boolean // 是否为远端 A2A 的 Agent：不展示会话模型与附件（附件不会转发给远端）
}>()

const emit = defineEmits<{
  send: [] // 发送
  stop: [] // 停止生成
  'update:modelId': [modelId?: number] // 修改会话模型
}>()

const prompt = defineModel<string>({ required: true })
const attachmentUrls = defineModel<string[]>('attachmentUrls', { required: true })
const webSearch = defineModel<boolean>('webSearch', { required: true })
const reasoningLevel = defineModel<string>('reasoningLevel')

const inputRef = ref<InputInstance>()
const fileUploadRef = ref<InstanceType<typeof SessionFileUpload>>()
const canSend = computed(() => !props.disabled && !props.streaming && !!prompt.value.trim())

/** 提交：发送按钮与回车共用 */
function handleSubmit() {
  if (canSend.value) {
    emit('send')
  }
}

/** 输入框回车：Enter 提交，Shift+Enter 换行；输入法组词时的回车只用于上屏（Safari 上屏后的回车 keyCode 为 229） */
function handleEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing || event.keyCode === 229) {
    return
  }
  event.preventDefault()
  handleSubmit()
}

defineExpose({
  focus: () => inputRef.value?.focus(), // 聚焦输入框
  uploading: computed(() => !!fileUploadRef.value?.uploading) // 附件是否上传中，上传中时不允许发送
})
</script>

<template>
  <el-form
    class="session-input mx-auto max-w-760px flex flex-col border border-[var(--el-border-color)] rounded-16px border-solid bg-[var(--el-bg-color)] px-12px pb-8px pt-10px shadow-[0_2px_12px_rgb(0_0_0/5%)] transition-colors focus-within:border-[var(--el-color-primary-light-5)]"
    @submit.prevent="handleSubmit"
  >
    <el-input
      ref="inputRef"
      v-model="prompt"
      type="textarea"
      :autosize="{ minRows: 2, maxRows: 8 }"
      resize="none"
      :disabled="disabled"
      placeholder="输入消息，Shift+Enter 换行"
      aria-label="消息输入框"
      @keydown.enter="handleEnter"
    />
    <div class="mt-6px flex items-center gap-8px">
      <div class="min-w-0 flex flex-1 flex-wrap items-center gap-6px">
        <!-- 远端 A2A 的 Agent：由对方运行，没有本地模型可选 -->
        <el-tag v-if="remote" type="success" round>远端 A2A 智能体</el-tag>
        <!-- 会话模型：为空时使用 Agent 的默认模型 -->
        <ModelSelect
          v-else
          :model-value="modelId"
          :type="AiModelTypeEnum.CHAT"
          clearable
          size="small"
          placeholder="Agent 默认模型"
          aria-label="会话模型"
          class="session-input__pill max-w-full !w-180px"
          :disabled="disabled || streaming"
          @update:model-value="(value?: number) => emit('update:modelId', value)"
        />
        <!-- 思考档位：模型配置了思考时可选 -->
        <el-select
          v-if="reasoningLevels.length > 0"
          v-model="reasoningLevel"
          size="small"
          placeholder="思考档位"
          aria-label="思考档位"
          class="session-input__pill !w-118px"
          :class="{ 'is-active': reasoningLevel !== 'off' }"
          :disabled="streaming"
        >
          <el-option
            v-for="level in reasoningLevels"
            :key="level"
            :label="`思考 · ${getReasoningLevelLabel(level)}`"
            :value="level"
          />
        </el-select>
        <!-- 联网搜索：Agent 开启时才可用 -->
        <el-tooltip
          v-if="webSearchEnabled"
          :content="webSearch ? '已开启智能搜索，点击关闭' : '开启后，本次提问会联网搜索'"
          placement="top"
        >
          <el-button
            round
            size="small"
            class="!h-28px"
            :type="webSearch ? 'primary' : 'default'"
            :plain="webSearch"
            :text="!webSearch"
            :bg="!webSearch"
            :aria-pressed="webSearch"
            aria-label="智能搜索"
            @click="webSearch = !webSearch"
          >
            <Icon icon="ep:compass" :size="13" class="mr-4px" /> 智能搜索
          </el-button>
        </el-tooltip>
      </div>
      <!-- 右侧：附件、发送 / 停止 -->
      <div class="flex flex-shrink-0 items-center gap-4px self-end">
        <SessionFileUpload
          v-if="!remote"
          ref="fileUploadRef"
          v-model="attachmentUrls"
          :limit="5"
          :disabled="disabled || streaming"
        />
        <el-tooltip
          v-if="streaming"
          :content="
            stopRequested
              ? compacting
                ? '正在整理上下文，整理结束后停止'
                : '正在停止'
              : '停止生成，保留已生成的内容'
          "
          placement="top"
        >
          <el-button
            type="primary"
            circle
            :loading="stopRequested"
            :aria-label="stopRequested ? '正在停止' : '停止生成'"
            @click="emit('stop')"
          >
            <span v-if="!stopRequested" class="block h-10px w-10px rounded-2px bg-current"></span>
          </el-button>
        </el-tooltip>
        <el-tooltip v-else content="发送（Enter）" placement="top">
          <el-button
            type="primary"
            circle
            native-type="submit"
            aria-label="发送"
            :disabled="!canSend"
          >
            <Icon icon="ep:top" :size="16" />
          </el-button>
        </el-tooltip>
      </div>
    </div>
  </el-form>
</template>

<style scoped>
/* 以下覆盖 Element Plus 组件内部的样式，无法用 UnoCSS 表达 */

/* 输入框：去掉自身边框，由外层容器统一呈现 */
.session-input :deep(.el-textarea__inner) {
  padding: 0 2px;
  font-size: 14px;
  line-height: 1.6;
  background: transparent;
  box-shadow: none;
}

/* 工具行胶囊：思考档位、模型 */
.session-input__pill :deep(.el-select__wrapper) {
  min-height: 28px;
  background: var(--el-fill-color-light);
  border-radius: 14px;
  box-shadow: none;
}

.session-input__pill :deep(.el-select__wrapper:hover) {
  background: var(--el-fill-color);
}

.session-input__pill.is-active :deep(.el-select__wrapper) {
  background: var(--el-color-primary-light-9);
}

.session-input__pill.is-active :deep(.el-select__selected-item),
.session-input__pill.is-active :deep(.el-select__caret) {
  color: var(--el-color-primary);
}
</style>
