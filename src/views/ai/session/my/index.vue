<template>
  <el-container
    class="left-0 top-0 h-full w-full flex-1 bg-[var(--el-bg-color)]"
    :class="pageFullscreen ? 'fixed z-1000 h-100vh w-100vw' : 'absolute'"
  >
    <!-- 左侧：会话列表 -->
    <SessionList
      v-show="!collapsed"
      :session-list="sessionList"
      :loading="sessionLoading"
      :active-id="activeSessionId"
      :fullscreen="pageFullscreen"
      @create="handleNewSession"
      @select="(item) => selectSession(item.id)"
      @rename="handleSessionRename"
      @pin="handleSessionPin"
      @delete="handleSessionDelete"
      @toggle-fullscreen="toggleFullscreen"
    />

    <!-- 右侧：会话 -->
    <el-container class="min-w-0 flex-col bg-[var(--el-bg-color)]">
      <el-header
        class="flex flex-row items-center gap-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid !h-52px !px-16px"
      >
        <el-tooltip :content="collapsed ? '展开会话列表' : '收起会话列表'" placement="bottom">
          <el-button
            text
            circle
            class="flex-shrink-0"
            :aria-label="collapsed ? '展开会话列表' : '收起会话列表'"
            @click="collapsed = !collapsed"
          >
            <Icon :icon="collapsed ? 'ep:expand' : 'ep:fold'" :size="17" />
          </el-button>
        </el-tooltip>
        <!-- 左上角：会话标题 -->
        <div class="min-w-0 flex-1 truncate text-15px font-600 text-[var(--el-text-color-primary)]">
          {{ activeSession?.title || '新会话' }}
        </div>
        <!-- 右上角：新会话可选 Agent；首条消息开始发送后固定，只展示当前 Agent 名称 -->
        <div v-if="!agentLocked && agentList.length > 0" class="min-w-0 flex flex-shrink-0">
          <el-tooltip
            content="发出首条消息后，会话固定使用该 Agent"
            placement="bottom"
            :show-after="600"
          >
            <el-select
              :model-value="activeAgent?.id"
              filterable
              placeholder="选择 Agent"
              no-match-text="没有匹配的 Agent"
              aria-label="选择 Agent"
              class="max-w-full !w-240px"
              @change="handleAgentChange"
            >
              <template v-if="activeAgent" #prefix>
                <el-avatar
                  :size="20"
                  :src="activeAgent.avatar || undefined"
                  class="flex-shrink-0 !bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]"
                >
                  <Icon icon="ep:cpu" :size="12" />
                </el-avatar>
              </template>
              <!-- 带描述的选项为两行，放开默认的单行高度 -->
              <el-option
                v-for="item in agentList"
                :key="item.id"
                :label="item.name"
                :value="item.id!"
                class="!h-auto !min-h-34px !py-4px"
              >
                <div class="max-w-320px flex items-center gap-8px overflow-hidden">
                  <el-avatar
                    :size="24"
                    :src="item.avatar || undefined"
                    class="flex-shrink-0 !bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]"
                  >
                    <Icon icon="ep:cpu" :size="14" />
                  </el-avatar>
                  <div class="min-w-0 flex-1 overflow-hidden">
                    <div class="truncate leading-18px">{{ item.name }}</div>
                    <div
                      v-if="item.description"
                      class="truncate text-12px leading-16px text-[var(--el-text-color-secondary)]"
                      :title="item.description"
                    >
                      {{ item.description }}
                    </div>
                  </div>
                </div>
              </el-option>
            </el-select>
          </el-tooltip>
        </div>
        <div
          v-else-if="activeSession?.agentName || activeAgent"
          class="max-w-240px min-w-0 flex flex-shrink-0 items-center gap-6px text-13px text-[var(--el-text-color-regular)]"
        >
          <el-avatar
            :size="20"
            :src="activeAgent?.avatar || undefined"
            class="flex-shrink-0 !bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]"
          >
            <Icon icon="ep:cpu" :size="12" />
          </el-avatar>
          <span class="truncate">{{ activeSession?.agentName || activeAgent?.name }}</span>
        </div>
        <!-- 右上角菜单：我的记忆、置顶、删除 -->
        <el-dropdown trigger="click" @command="handleMenuCommand">
          <el-button text circle aria-label="更多操作">
            <Icon icon="ep:more-filled" />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-if="activeAgent?.memoryEnabled" command="memory">
                <Icon icon="ep:collection" class="mr-4px" /> 我的记忆
              </el-dropdown-item>
              <el-dropdown-item v-if="activeSession" command="pin">
                <Icon :icon="activeSession.pinned ? 'ep:star-filled' : 'ep:star'" class="mr-4px" />
                {{ activeSession.pinned ? '取消置顶' : '置顶会话' }}
              </el-dropdown-item>
              <el-dropdown-item v-if="activeSession" command="delete" divided>
                <Icon icon="ep:delete" class="mr-4px" /> 删除会话
              </el-dropdown-item>
              <el-dropdown-item v-if="!activeSession && !activeAgent?.memoryEnabled" disabled>
                暂无可用操作
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>

      <!-- 主体：新会话时欢迎区与输入框成组居中，可整体滚动；有消息时消息区滚动、输入框贴底 -->
      <div
        class="relative min-h-0 flex flex-1 flex-col"
        :class="welcomeVisible ? 'overflow-y-auto' : 'overflow-hidden'"
      >
        <!-- 情况一：没有可用的 Agent -->
        <el-empty
          v-if="!agentLoading && agentList.length === 0"
          class="flex-1"
          description="暂无可用的 Agent，请先在「Agent 配置」中创建，或到市场挑选"
        />
        <!-- 情况二：消息加载中 -->
        <div v-else-if="messageLoading" v-loading="true" class="flex-1"></div>
        <!-- 情况三：已选中会话，展示消息列表 -->
        <SessionMessageList
          v-else-if="activeSessionId && messageList.length > 0"
          ref="messageListRef"
          class="min-h-0 flex-1"
          :list="messageList"
          :streaming="streaming"
          :source-message="sourceMessage"
          :source-type="sourceType"
          @toggle-source="handleSourceToggle"
          @regenerate="handleRegenerate"
          @edit-resend="handleEditResend"
        />
        <!-- 情况四：新会话，纵向展示 Agent 头像、名称、欢迎语、预设问题 -->
        <div
          v-else-if="activeAgent"
          class="mx-auto mt-auto box-border w-full max-w-800px flex flex-col items-center px-20px pb-20px pt-32px text-center"
        >
          <el-avatar
            :size="56"
            :src="activeAgent.avatar || undefined"
            class="flex-shrink-0 !bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]"
          >
            <Icon icon="ep:cpu" :size="28" />
          </el-avatar>
          <div
            class="mt-12px max-w-full truncate text-22px font-600 text-[var(--el-text-color-primary)]"
          >
            {{ activeAgent.name }}
          </div>
          <div
            class="mt-8px max-w-600px whitespace-pre-wrap text-14px leading-relaxed text-[var(--el-text-color-secondary)]"
          >
            {{ activeAgent.welcomeMessage || DEFAULT_WELCOME_MESSAGE }}
          </div>
          <!-- 预设问题：有才展示，放在输入框上方 -->
          <div
            v-if="activeAgent.presetQuestions?.length"
            class="mt-20px max-w-full flex flex-wrap justify-center gap-8px"
          >
            <el-button
              v-for="question in activeAgent.presetQuestions"
              :key="question"
              round
              size="small"
              class="!ml-0 max-w-full"
              @click="sendPresetQuestion(question)"
            >
              <span class="truncate">{{ question }}</span>
            </el-button>
          </div>
        </div>
        <!-- 兜底占位：Agent 加载中等 -->
        <div v-else class="flex-1"></div>

        <!-- 输入框：与消息阅读列同轴、限宽 -->
        <div
          class="box-border w-full flex-shrink-0 px-20px"
          :class="welcomeVisible ? '' : 'pb-16px pt-4px'"
        >
          <SessionMessageInput
            ref="messageInputRef"
            v-model="prompt"
            v-model:attachment-urls="attachmentUrls"
            v-model:web-search="webSearch"
            v-model:reasoning-level="reasoningLevel"
            :disabled="!activeAgent"
            :streaming="streaming"
            :stop-requested="stopRequested"
            :web-search-enabled="activeAgent?.webSearchEnabled"
            :reasoning-levels="reasoningLevels"
            :model-id="currentModelId"
            @update:model-id="handleModelChange"
            @send="sendMessage()"
            @stop="handleStop"
          />
        </div>

        <!-- 新会话：底部留白，欢迎区与输入框整组略偏上 -->
        <div v-if="welcomeVisible" class="mb-auto flex-shrink-0 pb-12vh"></div>
      </div>
    </el-container>

    <!-- 来源栏：整个会话共用一个，展示单条消息的网页、知识引用 -->
    <SessionMessageSources
      v-model:type="sourceType"
      :message="sourceMessage"
      @close="closeSource"
    />

    <!-- 我的记忆 -->
    <SessionMemoryDrawer ref="memoryRef" :agent-id="activeAgentId" />
  </el-container>
</template>

<script setup lang="ts">
import { parseId } from '@/utils/id'
import { getFileNameFromUrl } from '@/utils/file'

import { useFullscreen } from '@vueuse/core'
import { useCache } from '@/hooks/web/useCache'
import { AgentApi, Agent } from '@/api/ai/agent'
import { ModelApi, ModelVO } from '@/api/ai/model'
import { SessionApi, Session } from '@/api/ai/session'
import { SessionMessageApi, SessionStreamHandlers } from '@/api/ai/session/message'
import {
  AiModelTypeEnum,
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  AiSessionSourceTypeEnum,
  AiSessionStreamEventEnum
} from '@/views/ai/utils/constants'
import { getReasoningLevels, getSessionMessageText } from '@/views/ai/utils/utils'
import type { AiSessionMessageItem } from '@/views/ai/utils/utils'
import SessionList from '../SessionList.vue'
import SessionMessageList from '../SessionMessageList.vue'
import SessionMemoryDrawer from '../components/SessionMemoryDrawer.vue'
import SessionMessageInput from '../components/SessionMessageInput.vue'
import SessionMessageSources from '../components/SessionMessageSources.vue'

/** AI Agent 会话 */
defineOptions({ name: 'AiSession' })

const route = useRoute() // 路由
const { resolve } = useRouter() // 路由
const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const { wsCache } = useCache() // 本地缓存

const AGENT_ID_CACHE_KEY = 'AI_SESSION_AGENT_ID' // 缓存 Key：上次选择的 Agent 编号
const DEFAULT_AGENT_CODE = 'default' // 内置默认 Agent（通用助手）的标识，新会话空白页默认使用
const DEFAULT_WELCOME_MESSAGE = '你好，有什么可以帮你的？' // Agent 未配置欢迎语时的兜底文案
const MAX_RESUME_ATTEMPTS = 3 // 断线后最多自动续传的次数
const RESUME_DELAY_MS = 500 // 续传的等待基数，单位：毫秒
const STOP_CONFIRM_DELAY_MS = 30_000 // 停止后等待终态的时长，超时回读确认，单位：毫秒

// ==================== 页面布局 ====================

const collapsed = ref(document.body.clientWidth < 768) // 会话列表是否收起；窄窗口默认收起
const { isFullscreen, enter, exit } = useFullscreen() // 浏览器全屏
const pageFullscreen = ref(false) // 会话页是否全屏

/** 切换全屏：浏览器全屏，同时会话页铺满视口 */
const toggleFullscreen = async () => {
  if (pageFullscreen.value) {
    await exit()
    return
  }
  await enter()
  pageFullscreen.value = true
}

/** 退出浏览器全屏（含 Esc）时，会话页同步退出全屏 */
watch(isFullscreen, (value) => {
  if (!value) {
    pageFullscreen.value = false
  }
})

// ==================== Agent ====================

const agentList = ref<Agent[]>([]) // Agent 列表
const agentLoading = ref(false) // Agent 列表加载中
const activeAgentId = ref<number>() // 当前选中的 Agent 编号
const activeAgent = computed(() => agentList.value.find((item) => item.id === activeAgentId.value))

/** 加载 Agent 精简列表 */
const getAgentList = async () => {
  agentLoading.value = true
  try {
    agentList.value = await AgentApi.getAgentSimpleList()
  } finally {
    agentLoading.value = false
  }
}

/** 新会话空白页选中 Agent：保留输入框内容，发出第一条消息后会话绑定该 Agent */
const selectAgent = (agentId: number) => {
  resetSession()
  activeAgentId.value = agentId
  wsCache.set(AGENT_ID_CACHE_KEY, agentId)
}

/** Agent 是否已固定：首条消息开始发送（含创建会话中）或已有会话时，不再允许切换 */
const agentLocked = computed(() => !!activeSessionId.value || streaming.value)

/** 右上角选择器切换 Agent：只在新会话、未开始发送时生效，避免会话绑错 Agent */
const handleAgentChange = (agentId: number) => {
  if (agentLocked.value) {
    return
  }
  selectAgent(agentId)
  nextTick(() => messageInputRef.value?.focus())
}

/** 获得初始 Agent：优先路由参数，其次内置通用助手，再次缓存，最后第一个 */
const resolveInitialAgentId = (): number | undefined => {
  const exists = (id?: number) => !!id && agentList.value.some((item) => item.id === id)
  const queryAgentId = parseId(route.query.agentId)
  if (exists(queryAgentId)) {
    return queryAgentId
  }
  if (route.query.agentId) {
    message.warning('指定的 Agent 不存在、已关闭或已被删除')
  }
  const defaultAgent = agentList.value.find((item) => item.code === DEFAULT_AGENT_CODE)
  if (defaultAgent) {
    return defaultAgent.id
  }
  const cacheAgentId = parseId(wsCache.get(AGENT_ID_CACHE_KEY))
  if (exists(cacheAgentId)) {
    return cacheAgentId
  }
  return agentList.value[0]?.id
}

// ==================== 会话 ====================

const sessionList = ref<Session[]>([]) // 会话列表
const sessionLoading = ref(false) // 会话列表加载中
const activeSessionId = ref<number>() // 当前选中的会话编号，为空表示新会话
const activeSession = computed(() =>
  sessionList.value.find((item) => item.id === activeSessionId.value)
)

/** 加载会话列表 */
const getSessionList = async () => {
  sessionLoading.value = true
  try {
    sessionList.value = await SessionApi.getSessionMyList()
  } finally {
    sessionLoading.value = false
  }
}

/** 回到新会话：断开接收，清空当前会话、新会话选择的模型与消息 */
const resetSession = () => {
  stopStream()
  activeSessionId.value = undefined
  draftModelId.value = undefined
  messageList.value = []
}

/** 新会话：首次发送时才创建会话 */
const handleNewSession = () => {
  if (!activeSessionId.value) {
    message.warning('已经是新会话')
  } else {
    resetSession()
  }
  nextTick(() => messageInputRef.value?.focus())
}

/** 选中会话：直接加载它的 Agent */
const selectSession = async (sessionId: number) => {
  if (sessionId === activeSessionId.value) {
    // 断线后允许重开当前会话；接收或加载中避免重复请求
    if (streaming.value || messageLoading.value || !hasInterruptedMessage()) {
      return
    }
  }
  stopStream()
  const session = sessionList.value.find((item) => item.id === sessionId)
  if (session) {
    activeAgentId.value = session.agentId
  }
  activeSessionId.value = sessionId
  messageList.value = []
  await getSessionMessageList()
}

/** 修改会话标题 */
const handleSessionRename = async (session: Session, title: string) => {
  await SessionApi.updateSessionMy({ id: session.id, title })
  session.title = title
  message.success(t('common.updateSuccess'))
}

/** 置顶、取消置顶会话 */
const handleSessionPin = async (session: Session) => {
  const pinned = !session.pinned
  await SessionApi.updateSessionMy({ id: session.id, pinned })
  message.success(pinned ? '已置顶' : '已取消置顶')
  await getSessionList()
}

/** 右上角菜单 */
const handleMenuCommand = (command: string) => {
  if (command === 'memory') {
    memoryRef.value?.open()
  } else if (command === 'pin' && activeSession.value) {
    handleSessionPin(activeSession.value)
  } else if (command === 'delete' && activeSession.value) {
    handleSessionDelete(activeSession.value)
  }
}

/** 删除会话 */
const handleSessionDelete = async (session: Session) => {
  try {
    await message.delConfirm(`确认删除会话「${session.title}」？`)
    await SessionApi.deleteSessionMy(session.id)
    if (session.id === activeSessionId.value) {
      resetSession()
    }
    message.success(t('common.delSuccess'))
    await getSessionList()
  } catch {}
}

// ==================== 输入区：模型、思考档位、联网、附件 ====================

const prompt = ref('') // 输入框内容
const attachmentUrls = ref<string[]>([]) // 本轮附件
const webSearch = ref(false) // 是否联网搜索
const messageInputRef = ref() // 输入区
const memoryRef = ref() // 长期记忆抽屉
const draftModelId = ref<number>() // 新会话（尚未创建）选择的模型
const currentModelId = computed(() =>
  activeSessionId.value ? activeSession.value?.modelId : draftModelId.value
) // 当前选中的会话模型

const chatModelList = ref<ModelVO[]>([]) // 对话模型列表，用于读取思考档位
const reasoningLevel = ref<string>() // 本轮思考档位
/** 生效模型：会话改选的模型优先，否则 Agent 默认模型 */
const effectiveModel = computed(() => {
  const modelId = currentModelId.value || activeAgent.value?.modelId
  return chatModelList.value.find((item) => item.id === modelId)
})
/** 生效模型可选的思考档位 */
const reasoningLevels = computed(() => getReasoningLevels(effectiveModel.value?.reasoningConfig))
watch(
  effectiveModel,
  (model) => {
    reasoningLevel.value = model?.reasoningConfig?.defaultLevel
  },
  { immediate: true }
)

/** 修改会话模型：已有会话立即保存，新会话在创建时一并保存 */
const handleModelChange = async (modelId?: number) => {
  if (!activeSessionId.value || !activeSession.value) {
    draftModelId.value = modelId
    return
  }
  const session = activeSession.value
  await SessionApi.updateSessionModelMy({ id: session.id, modelId })
  session.modelId = modelId
  message.success(t('common.updateSuccess'))
}

// ==================== 消息 ====================

const messageList = ref<AiSessionMessageItem[]>([]) // 消息列表
const messageLoading = ref(false) // 消息列表加载中
const messageListRef = ref() // 消息列表 Ref
/** 是否展示新会话欢迎区：与模板分支一致，欢迎区与输入框成组居中 */
const welcomeVisible = computed(
  () =>
    agentList.value.length > 0 &&
    !messageLoading.value &&
    !(activeSessionId.value && messageList.value.length > 0) &&
    !!activeAgent.value
)
let pageActive = true // 页面是否处于激活状态

/** 加载消息列表，自动续传生成中的助手消息 */
const getSessionMessageList = async () => {
  const sessionId = activeSessionId.value
  if (!sessionId || !pageActive) {
    return
  }
  messageLoading.value = true
  try {
    const list = await SessionMessageApi.getSessionMessageMyList(sessionId)
    // 加载期间切换了会话、离开了页面或已在接收，丢弃结果
    if (sessionId !== activeSessionId.value || !pageActive || streaming.value) {
      return
    }
    messageList.value = list
  } finally {
    // 只复位本会话的加载状态，避免旧会话的响应结束新会话的加载
    if (sessionId === activeSessionId.value) {
      messageLoading.value = false
    }
  }
  scrollToBottom(true)
  // 续传生成中的助手消息
  const generatingMessage = messageList.value.find(
    (item) =>
      item.role === AiSessionMessageRoleEnum.ASSISTANT &&
      item.status === AiSessionMessageStatusEnum.GENERATING
  )
  if (generatingMessage) {
    // 后台续传，不等待流结束，避免阻塞会话切换和页面初始化
    resumeMessage(generatingMessage).catch(() => {})
  }
}

/** 是否有已中断接收、仍在生成的助手消息 */
const hasInterruptedMessage = () =>
  messageList.value.some(
    (item) =>
      item.role === AiSessionMessageRoleEnum.ASSISTANT &&
      item.status === AiSessionMessageStatusEnum.GENERATING &&
      item.interrupted
  )

// ==================== 来源栏 ====================

const sourceTarget = shallowRef<AiSessionMessageItem>() // 来源栏查看的消息
const sourceType = ref<string>(AiSessionSourceTypeEnum.WEB) // 来源栏查看的来源类型
let sourceTrigger: HTMLElement | undefined // 打开来源栏的入口，关闭后把焦点还给它
/** 来源栏实际展示的消息：消息不在当前列表（切换会话、新会话）时不展示 */
const sourceMessage = computed(() =>
  messageList.value.find((item) => item.id === sourceTarget.value?.id)
)

/** 打开来源栏；再次点击同一入口时收起 */
const handleSourceToggle = (item: AiSessionMessageItem, type: string) => {
  if (sourceMessage.value?.id === item.id && sourceType.value === type) {
    closeSource()
    return
  }
  sourceTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  sourceTarget.value = item
  sourceType.value = type
}

/** 关闭来源栏 */
const closeSource = () => {
  sourceTarget.value = undefined
  sourceTrigger?.focus({ preventScroll: true })
  sourceTrigger = undefined
}

/** 滚动到底部 */
const scrollToBottom = async (force = false) => {
  await nextTick()
  messageListRef.value?.scrollToBottom(force)
}

// ==================== 发送与流式接收 ====================

const streaming = ref(false) // 是否正在接收流
const stopRequested = ref(false) // 是否已点击停止，等待服务端终态
let stopSubmitted = false // 停止请求是否已提交
let stopTimer: ReturnType<typeof setTimeout> | undefined // 停止等待的定时器
let streamController: AbortController | undefined // SSE 中止控制器
let streamingMessage: AiSessionMessageItem | undefined // 当前接收的助手消息
let streamSeq = 0 // 流序号，用于丢弃过期流的事件

/** 发送预设问题 */
const sendPresetQuestion = (question: string) => {
  prompt.value = question
  sendMessage()
}

/** 取用户消息附件的地址（后端返回的是临时地址，发送时由后端校验并规范化）；没有可用地址的附件不重发 */
const getAttachmentUrls = (userMessage: AiSessionMessageItem): string[] | undefined => {
  const urls = (userMessage.attachments || [])
    .map((item) => item.url)
    .filter((url): url is string => !!url)
  return urls.length > 0 ? urls : undefined
}

/** 重新生成：用上一条用户消息的内容追加新一轮 */
const handleRegenerate = (assistantMessage: AiSessionMessageItem) => {
  const index = messageList.value.findIndex((item) => item.id === assistantMessage.id)
  const userMessage = messageList.value
    .slice(0, index)
    .reverse()
    .find((item) => item.role === AiSessionMessageRoleEnum.USER)
  if (!userMessage) {
    return
  }
  sendMessage({
    content: getSessionMessageText(userMessage),
    attachments: getAttachmentUrls(userMessage)
  })
}

/** 编辑后重发：内容与附件回填输入框，修改后发送，追加新一轮 */
const handleEditResend = (userMessage: AiSessionMessageItem) => {
  prompt.value = getSessionMessageText(userMessage)
  attachmentUrls.value = getAttachmentUrls(userMessage) || []
  nextTick(() => messageInputRef.value?.focus())
}

/** 发送消息：输入区提交、预设问题、重新生成的统一入口；override 用于重新生成，使用指定的内容与附件 */
const sendMessage = async (override?: { content: string; attachments?: string[] }) => {
  // 1. 校验
  const content = (override ? override.content : prompt.value).trim()
  if (!content) {
    message.warning('请输入你的问题')
    return
  }
  if (streaming.value || !activeAgentId.value) {
    return
  }
  // 附件仍在上传时不发送，避免本轮漏带、下一轮误带
  if (!override && messageInputRef.value?.uploading) {
    message.warning('附件上传中，请稍候再发送')
    return
  }

  // 2. 新会话时，先创建会话
  if (!activeSessionId.value) {
    const seq = streamSeq // 切换 Agent、会话时序号会变化
    streaming.value = true // 防止重复发送
    try {
      const sessionId = await SessionApi.createSessionMy(activeAgentId.value)
      // 创建期间切换了 Agent 或会话，不再发送
      if (seq !== streamSeq) {
        return
      }
      activeSessionId.value = sessionId
      await getSessionList()
      // 新会话选择了模型时，保存到会话
      if (seq === streamSeq && draftModelId.value && activeSession.value) {
        const session = activeSession.value
        await SessionApi.updateSessionModelMy({ id: session.id, modelId: draftModelId.value })
        session.modelId = draftModelId.value
      }
    } catch {
      return
    } finally {
      // 已切换时，接收状态归新的 Agent、会话所有，不再复位
      if (seq === streamSeq) {
        streaming.value = false
      }
    }
    if (seq !== streamSeq) {
      return
    }
  }
  const sessionId = activeSessionId.value!

  // 3. 追加用户消息、助手消息；编号为临时值，由 stream 事件回填
  let attachments: string[] | undefined
  if (override) {
    attachments = override.attachments?.length ? [...override.attachments] : undefined
  } else {
    prompt.value = ''
    attachments = attachmentUrls.value.length > 0 ? [...attachmentUrls.value] : undefined
    attachmentUrls.value = []
  }
  const now = new Date()
  messageList.value.push({
    id: -now.getTime(),
    sessionId,
    role: AiSessionMessageRoleEnum.USER,
    parts: [{ id: 'p1', type: AiSessionMessagePartTypeEnum.TEXT, text: content }],
    status: AiSessionMessageStatusEnum.SUCCESS,
    attachments: attachments?.map((url) => ({ name: getFileNameFromUrl(url), url })),
    createTime: now
  })
  messageList.value.push({
    id: -now.getTime() - 1,
    sessionId,
    role: AiSessionMessageRoleEnum.ASSISTANT,
    parts: [],
    status: AiSessionMessageStatusEnum.GENERATING,
    createTime: now
  })
  // 取回响应式对象，保证视图更新
  const assistantMessage = messageList.value[messageList.value.length - 1]
  scrollToBottom(true)

  // 4. 流式接收
  await runStream(assistantMessage, (controller, handlers) =>
    SessionMessageApi.sendSessionMessageStream(
      {
        sessionId,
        content,
        webSearch: webSearch.value && !!activeAgent.value?.webSearchEnabled,
        attachmentUrls: attachments,
        reasoningLevel: reasoningLevels.value.length > 0 ? reasoningLevel.value : undefined
      },
      controller,
      handlers
    )
  )
}

/** 续传助手消息 */
const resumeMessage = async (assistantMessage: AiSessionMessageItem) => {
  assistantMessage.parts = []
  assistantMessage.chunks = undefined
  assistantMessage.webSearchPages = undefined
  assistantMessage.interrupted = false
  await runStream(assistantMessage, (controller, handlers) =>
    SessionMessageApi.resumeSessionMessageStream(
      assistantMessage.id,
      undefined,
      controller,
      handlers
    )
  )
}

/** 执行流式接收，意外断线时自动续传 */
const runStream = async (
  assistantMessage: AiSessionMessageItem,
  open: (controller: AbortController, handlers: SessionStreamHandlers) => Promise<void>
) => {
  const seq = ++streamSeq
  resetStop()
  streaming.value = true
  streamingMessage = assistantMessage
  // 流状态
  const state = {
    messageId: assistantMessage.id > 0 ? assistantMessage.id : undefined,
    lastEventId: undefined as string | undefined,
    finished: false
  }
  const handlers = createStreamHandlers(assistantMessage, state, seq)
  let opener = open
  let attempts = 0
  let confirmed = false // 数据库是否已确认终态
  try {
    while (true) {
      const controller = new AbortController()
      streamController = controller
      try {
        // 异常交给下方续传判断
        await opener(controller, handlers)
      } catch {}
      // 已切换会话或离开页面
      if (seq !== streamSeq) {
        break
      }
      // 已收到终态，或已请求停止：不再续传
      if (state.finished || stopRequested.value) {
        break
      }
      // 无法续传，或已达上限
      if (!state.messageId || attempts >= MAX_RESUME_ATTEMPTS) {
        assistantMessage.interrupted = true
        message.warning('连接已中断，可稍后重新打开该会话继续查看')
        break
      }
      attempts++
      await new Promise((resolve) => setTimeout(resolve, RESUME_DELAY_MS * attempts))
      // 等待期间被停止
      if (seq !== streamSeq) {
        break
      }
      const messageId = state.messageId
      opener = (controller, handlers) =>
        SessionMessageApi.resumeSessionMessageStream(
          messageId,
          state.lastEventId,
          controller,
          handlers
        )
    }
    // 回读数据库终态，避免把连接关闭当作停止或完成
    if (seq === streamSeq && (state.finished || stopRequested.value)) {
      confirmed = await reconcileMessage(assistantMessage, seq)
      if (
        !confirmed &&
        seq === streamSeq &&
        assistantMessage.status === AiSessionMessageStatusEnum.GENERATING
      ) {
        assistantMessage.interrupted = true
        message.warning(
          stopRequested.value
            ? '连接已中断，停止结果尚未确认，请稍后重新打开该会话查看'
            : '连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看'
        )
      }
    }
  } finally {
    // 仍是当前流时才复位
    if (seq === streamSeq) {
      resetStop()
      streaming.value = false
      streamController = undefined
      streamingMessage = undefined
    }
  }
  if ((state.finished || confirmed) && seq === streamSeq) {
    await scrollToBottom()
    await getSessionList()
  }
}

/** 创建 SSE 回调 */
const createStreamHandlers = (
  assistantMessage: AiSessionMessageItem,
  state: { messageId?: number; lastEventId?: string; finished: boolean },
  seq: number
): SessionStreamHandlers => ({
  onEvent: (event) => {
    if (seq !== streamSeq) {
      return
    }
    // 记录事件编号，用于续传
    if (event.id) {
      state.lastEventId = event.id
    }
    switch (event.event) {
      // 助手消息编号
      case AiSessionStreamEventEnum.STREAM:
        state.messageId = parseId(event.data) as number
        assistantMessage.id = state.messageId
        // 消息落库前点击了停止，此时再提交
        if (stopRequested.value) {
          submitStop(seq)
        }
        break
      // 片段文本增量：按 partId 追加，没有就新建
      case AiSessionStreamEventEnum.DELTA: {
        const { partId, partType, text } = event.data || {}
        if (!partId) {
          break
        }
        const part = assistantMessage.parts.find((item) => item.id === partId)
        if (part) {
          part.text = (part.text || '') + (text || '')
        } else {
          assistantMessage.parts.push({ id: partId, type: partType, text: text || '' })
        }
        scrollToBottom()
        break
      }
      // 完整片段（工具调用）：按编号替换，没有就追加
      case AiSessionStreamEventEnum.PART: {
        const part = event.data
        if (!part?.id) {
          break
        }
        const index = assistantMessage.parts.findIndex((item) => item.id === part.id)
        if (index >= 0) {
          assistantMessage.parts[index] = part
        } else {
          assistantMessage.parts.push(part)
        }
        scrollToBottom()
        break
      }
      // 引用：整体替换
      case AiSessionStreamEventEnum.REFS:
        assistantMessage.chunks = event.data?.chunks
        assistantMessage.webSearchPages = event.data?.webSearchPages
        break
      // Token 用量
      case AiSessionStreamEventEnum.USAGE:
        Object.assign(assistantMessage, event.data)
        break
      // 终态：生成结束
      case AiSessionStreamEventEnum.DONE:
        state.finished = true
        clearStopTimer()
        // 已请求停止时，终态以数据库为准
        if (
          !stopRequested.value &&
          assistantMessage.status === AiSessionMessageStatusEnum.GENERATING
        ) {
          assistantMessage.status = event.data?.status ?? AiSessionMessageStatusEnum.SUCCESS
        }
        break
      // 终态：生成失败
      case AiSessionStreamEventEnum.ERROR:
        state.finished = true
        clearStopTimer()
        assistantMessage.status = AiSessionMessageStatusEnum.FAILED
        assistantMessage.errorMessage = event.data ? String(event.data) : undefined
        break
      // 其它事件：忽略
    }
  },
  onError: (error) => {
    // 抛出异常，终止 fetch-event-source 的自动重试
    throw error
  },
  onClose: () => {}
})

/** 回读数据库中的助手消息：已终态时以数据库为准；仍在生成时只同步状态，保留已收到的内容 */
const reconcileMessage = async (assistantMessage: AiSessionMessageItem, seq: number) => {
  const list = await SessionMessageApi.getSessionMessageMyList(assistantMessage.sessionId).catch(
    () => undefined
  )
  const saved = list?.find((item) => item.id === assistantMessage.id)
  if (seq !== streamSeq || !saved) {
    return false
  }
  if (saved.status === AiSessionMessageStatusEnum.GENERATING) {
    // 例如传输层 ERROR：服务端仍在生成，恢复为可续传
    assistantMessage.status = saved.status
    assistantMessage.errorMessage = undefined
    return false
  }
  Object.assign(assistantMessage, saved, { interrupted: false, errorMessage: undefined })
  return true
}

/** 停止接收：切换会话、离开页面时使用，服务端继续生成 */
const stopStream = () => {
  messageLoading.value = false
  if (streamingMessage?.status === AiSessionMessageStatusEnum.GENERATING) {
    streamingMessage.interrupted = true
  }
  streamSeq++
  resetStop()
  streamController?.abort()
  streamController = undefined
  streamingMessage = undefined
  streaming.value = false
}

/** 停止生成：消息落库前点击时先记录，收到 stream 事件后再提交 */
const handleStop = () => {
  const assistantMessage = streamingMessage
  if (
    stopRequested.value ||
    !assistantMessage ||
    assistantMessage.status !== AiSessionMessageStatusEnum.GENERATING
  ) {
    return
  }
  stopRequested.value = true
  const seq = streamSeq
  if (assistantMessage.id > 0) {
    submitStop(seq)
    return
  }
  stopTimer = setTimeout(() => {
    stopTimer = undefined
    if (seq === streamSeq && stopRequested.value && !stopSubmitted) {
      message.warning('消息尚未提交，停止请求等待中，请勿重复发送')
    }
  }, STOP_CONFIRM_DELAY_MS)
}

/** 提交停止请求，继续接收 SSE 直到服务端终态 */
const submitStop = async (seq: number) => {
  const assistantMessage = streamingMessage
  if (seq !== streamSeq || !assistantMessage || stopSubmitted) {
    return
  }
  stopSubmitted = true
  clearStopTimer()
  try {
    await SessionMessageApi.stopSessionMessageMy(assistantMessage.sessionId)
  } catch {
    if (seq === streamSeq && stopRequested.value) {
      resetStop()
      message.error('停止失败，本次生成仍在继续，请重试')
    }
    return
  }
  if (seq !== streamSeq || !stopRequested.value) {
    return
  }
  // 长时间未收到终态时，回读确认
  stopTimer = setTimeout(() => confirmStop(assistantMessage, seq), STOP_CONFIRM_DELAY_MS)
}

/** 确认停止结果：数据库已终态时关闭连接，由 runStream 收尾 */
const confirmStop = async (assistantMessage: AiSessionMessageItem, seq: number) => {
  stopTimer = undefined
  const confirmed = await reconcileMessage(assistantMessage, seq)
  if (seq !== streamSeq || !stopRequested.value) {
    return
  }
  if (confirmed) {
    streamController?.abort()
  } else {
    message.warning('停止请求已提交，仍在等待服务端确认，可稍后重新打开该会话查看')
  }
}

/** 复位停止状态 */
const resetStop = () => {
  stopRequested.value = false
  stopSubmitted = false
  clearStopTimer()
}

/** 清除停止等待的定时器 */
const clearStopTimer = () => {
  if (stopTimer) {
    clearTimeout(stopTimer)
    stopTimer = undefined
  }
}

// ==================== 初始化 ====================

let initialized = false // 是否已初始化
let handledQueryAgentId: number | undefined // 已处理过的路由 agentId

// ==================== 首页动作 ====================

/** 首页动作：新建会话、继续指定会话、以指定 Agent 开始新会话 */
type HomeAction = { type: 'new' } | { type: 'session' | 'agent'; id: number }
const HOME_ACTION_STATE_KEY = 'aiSessionHomeAction' // 路由 state 的 Key，与 AI 首页保持一致
let pendingHomeAction: HomeAction | undefined // 已取出、待执行的首页动作

/**
 * 取出首页动作：首页跳转时放在路由 state，取出后立即置空，
 * 使标签切换、浏览器前进后退回到该页时不会重复执行，也就不会重置当前会话
 */
const takeHomeAction = () => {
  const state = window.history.state
  const action = state?.[HOME_ACTION_STATE_KEY] as HomeAction | null | undefined
  if (!action) {
    return
  }
  // 置空而不是删除：vue-router 记录的 state 会与 history.state 合并，删除的 Key 会被还原
  window.history.replaceState({ ...state, [HOME_ACTION_STATE_KEY]: null }, '')
  pendingHomeAction = action
}

/** 执行首页动作：页面已缓存时复用当前实例，只切换到目标会话或 Agent；输入框内容保留 */
const applyHomeAction = async (action: HomeAction) => {
  if (action.type === 'session') {
    if (!sessionList.value.some((item) => item.id === action.id)) {
      await getSessionList()
    }
    if (sessionList.value.some((item) => item.id === action.id)) {
      await selectSession(action.id)
    } else {
      message.warning('指定的会话不存在或已被删除')
    }
    return
  }
  if (action.type === 'agent') {
    if (!agentList.value.some((item) => item.id === action.id)) {
      await getAgentList()
    }
    if (!agentList.value.some((item) => item.id === action.id)) {
      message.warning('指定的 Agent 不存在、已关闭或已被删除')
      return
    }
    // 已是该 Agent 的新会话时保持不变
    if (activeSessionId.value || activeAgentId.value !== action.id) {
      selectAgent(action.id)
    }
  } else if (activeSessionId.value) {
    resetSession()
  }
  nextTick(() => messageInputRef.value?.focus())
}

/** 初始化 */
onMounted(async () => {
  takeHomeAction()
  handledQueryAgentId = parseId(route.query.agentId) || undefined
  ModelApi.getModelSimpleList(AiModelTypeEnum.CHAT).then((list) => (chatModelList.value = list))
  await Promise.all([getAgentList(), getSessionList()])
  const homeAction = pendingHomeAction
  pendingHomeAction = undefined
  const sessionId = parseId(route.query.id)
  if (homeAction) {
    // 从首页进入：按首页动作打开
    await applyHomeAction(homeAction)
  } else if (sessionId) {
    // URL 带会话编号时，回到该会话，并加载它的 Agent
    if (sessionList.value.some((item) => item.id === sessionId)) {
      await selectSession(sessionId)
    } else {
      message.warning('指定的会话不存在或已被删除')
    }
  }
  // 否则是新会话空白页：路由指定的 Agent，默认使用通用助手
  if (!activeSessionId.value && !activeAgent.value) {
    const agentId = resolveInitialAgentId()
    if (agentId) {
      selectAgent(agentId)
    }
  }
  initialized = true
  syncUrl()
})

/** 再次激活：首页动作优先；带入新的 agentId 时，切换 Agent；否则恢复失活时断开的接收 */
onActivated(() => {
  pageActive = true
  takeHomeAction()
  if (!initialized) {
    return
  }
  if (pendingHomeAction) {
    const action = pendingHomeAction
    pendingHomeAction = undefined
    applyHomeAction(action)
    return
  }
  const agentId = parseId(route.query.agentId)
  if (agentId && agentId !== handledQueryAgentId) {
    handledQueryAgentId = agentId
    // 从 Agent 配置「开始对话」进入：预选该 Agent 的新会话
    if (agentList.value.some((item) => item.id === agentId)) {
      selectAgent(agentId)
    } else {
      // 可能是新建的 Agent，重新加载列表
      getAgentList().then(() => {
        if (agentList.value.some((item) => item.id === agentId)) {
          selectAgent(agentId)
        }
      })
    }
    return
  }
  // 失活时丢弃了加载结果或断开了接收，重新加载并续传
  if (
    activeSessionId.value &&
    !streaming.value &&
    !messageLoading.value &&
    (messageList.value.length === 0 || hasInterruptedMessage())
  ) {
    getSessionMessageList()
  }
})

/** 同步当前 Agent、会话到 URL：只改地址栏，不触发路由跳转，避免页面重新渲染 */
const syncUrl = () => {
  const url = resolve({
    path: route.path,
    query: {
      ...(activeAgentId.value ? { agentId: String(activeAgentId.value) } : {}),
      ...(activeSessionId.value ? { id: String(activeSessionId.value) } : {})
    }
  }).href
  window.history.replaceState(window.history.state, '', url)
}
watch([activeAgentId, activeSessionId], () => {
  if (initialized) {
    syncUrl()
  }
})

/** 切换会话：清空来源栏；首次发送创建会话时保留 */
watch(activeSessionId, (_, oldValue) => {
  if (oldValue) {
    sourceTarget.value = undefined
    sourceTrigger = undefined
  }
})

/** 切换标签页：只断开接收，不终止生成 */
onDeactivated(() => {
  pageActive = false
  stopStream()
})

/** 离开页面 */
onBeforeUnmount(() => {
  pageActive = false
  stopStream()
})
</script>
