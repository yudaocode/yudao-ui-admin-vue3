<!-- Agent 会话聊天页 -->
<script lang="ts">
/** 已缓存的会话页实例 key：AppView 的 KeepAlive 以路由 fullPath 区分实例，用于判断目标页是否已缓存 */
const cachedViewKeys = new Set<string>()
</script>

<script setup lang="ts">
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { AiModelRespVO } from '@/api/ai/model'
import type { AiSessionRespVO } from '@/api/ai/session'
import type {
  AiSessionMessageAnswerReqVO,
  AiSessionMessageRespVO,
  SessionMessageAsk,
  SessionMessagePart,
  SessionStreamHandlers
} from '@/api/ai/session/message'
import type { AiSessionMessageItem } from '@/views/ai/utils'

import { useDebounceFn, useFullscreen } from '@vueuse/core'

import { parseId } from '@/utils'
import { getFileNameFromUrl } from '@/utils/file'
import { useCache } from '@/hooks/web/useCache'
import { SilentRequestError } from '@/config/axios/service'
import { getSimpleAgentList } from '@/api/ai/agent'
import { getSimpleModelList } from '@/api/ai/model'
import {
  createSessionMy,
  deleteSessionMy,
  getSessionMyList,
  updateSessionModelMy,
  updateSessionMy
} from '@/api/ai/session'
import {
  answerSessionMessage,
  confirmSessionMessageTool,
  getSessionMessageMyList,
  resumeSessionMessageStream,
  sendSessionMessageStream,
  stopSessionMessageMy
} from '@/api/ai/session/message'
import {
  AiAgentModeEnum,
  AiModelTypeEnum,
  AiSessionCompactionStatusEnum,
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  AiSessionSourceTypeEnum,
  AiSessionStreamEventEnum,
  AiToolCallStatusEnum
} from '@/utils/constants'
import { SessionMemoryDrawer } from '@/views/ai/memory/components'
import {
  getReasoningLevels,
  resolveReasoningLevel,
  getSessionMessageAsk,
  getSessionMessageText,
  AI_SESSION_UPDATE_KEY,
  AI_SHOW_TOOL_PROCESS_KEY,
  getSessionSubAgents,
  isSessionSummaryMessage
} from '@/views/ai/utils'

import SessionList from './modules/session-list.vue'
import SessionMessageList from './modules/message-list.vue'
import { SessionMessageInput, SessionMessageSources, SessionWorkspace } from '../components'

defineOptions({ name: 'AiSession' })

const route = useRoute()
const { resolve, beforeEach } = useRouter()
const message = useMessage()
const { t } = useI18n()
const { wsCache } = useCache()

const AGENT_ID_CACHE_KEY = 'AI_SESSION_AGENT_ID' // 缓存 Key：上次选择的 Agent 编号
const DEFAULT_AGENT_CODE = 'default' // 内置默认 Agent（通用助手）的标识，新会话空白页默认使用
const DEFAULT_WELCOME_MESSAGE = '你好，有什么可以帮你的？' // Agent 未配置欢迎语时的兜底文案
const MAX_RESUME_ATTEMPTS = 3 // 断线后连续没有收到新事件时，最多自动续传的次数
const RESUME_DELAY_MS = 500 // 续传的等待基数，单位：毫秒
const STOP_CONFIRM_DELAY_MS = 30_000 // 停止后等待终态的时长，超时回读确认，单位：毫秒

// ==================== 页面布局 ====================

const collapsed = ref(document.body.clientWidth < 768) // 会话列表是否收起；窄窗口默认收起
const { isFullscreen, enter, exit } = useFullscreen() // 浏览器全屏
const pageFullscreen = ref(false) // 会话页是否全屏

/** 切换全屏：浏览器全屏，同时会话页铺满视口 */
async function toggleFullscreen() {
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

const agentList = ref<AiAgentRespVO[]>([])
const agentLoading = ref(false)
const activeAgentId = ref<number>()
const activeAgent = computed(() => agentList.value.find((item) => item.id === activeAgentId.value))
const activeAgentRemote = computed(() => activeAgent.value?.agentMode === AiAgentModeEnum.A2A) // 当前 Agent 是否为远端 A2A：由对方运行，本地的会话模型、思考档位、联网搜索、附件都不生效
// 是否展示工具调用的入参与结果：按当前 Agent 的设置，提供给工具分块；Agent 不在列表里时按展示
provide(
  AI_SHOW_TOOL_PROCESS_KEY,
  computed(() => activeAgent.value?.showToolProcess !== false)
)

/** 加载 Agent 精简列表 */
async function getAgentList() {
  agentLoading.value = true
  try {
    agentList.value = await getSimpleAgentList()
  } finally {
    agentLoading.value = false
  }
}

/** 新会话空白页选中 Agent：保留输入框内容，发出第一条消息后会话绑定该 Agent */
function selectAgent(agentId: number) {
  resetSession()
  activeAgentId.value = agentId
  wsCache.set(AGENT_ID_CACHE_KEY, agentId)
}

/** Agent 是否已固定：首条消息开始发送（含创建会话中）或已有会话时，不再允许切换 */
const agentLocked = computed(() => !!activeSessionId.value || streaming.value)

/** 右上角选择器切换 Agent：只在新会话、未开始发送时生效，避免会话绑错 Agent */
function handleAgentChange(agentId: number) {
  if (agentLocked.value) {
    return
  }
  selectAgent(agentId)
  nextTick(() => messageInputRef.value?.focus())
}

/** 获得初始 Agent：优先路由参数，其次内置通用助手，再次缓存，最后第一个 */
function resolveInitialAgentId(): number | undefined {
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

const sessionList = ref<AiSessionRespVO[]>([])
const sessionLoading = ref(false)
const activeSessionId = ref<number>() // 当前选中的会话编号，为空表示新会话
const activeSession = computed(() =>
  sessionList.value.find((item) => item.id === activeSessionId.value)
)

/** 加载会话列表 */
async function getSessionList() {
  sessionLoading.value = true
  try {
    sessionList.value = await getSessionMyList()
  } finally {
    sessionLoading.value = false
  }
}

/** 回到新会话：断开接收，清空当前会话、新会话选择的模型与消息 */
function resetSession() {
  stopStream()
  activeSessionId.value = undefined
  draftModelId.value = undefined
  messageList.value = []
}

/** 新会话：首次发送时才创建会话 */
function handleNewSession() {
  if (!activeSessionId.value) {
    message.warning('已经是新会话')
  } else {
    resetSession()
  }
  nextTick(() => messageInputRef.value?.focus())
}

/** 选中会话：直接加载它的 Agent */
async function selectSession(sessionId: number) {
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
async function handleSessionRename(session: AiSessionRespVO, title: string) {
  await updateSessionMy({ id: session.id, title })
  session.title = title
  message.success(t('common.updateSuccess'))
}

/** 置顶、取消置顶会话 */
async function handleSessionPin(session: AiSessionRespVO) {
  const pinned = !session.pinned
  await updateSessionMy({ id: session.id, pinned })
  message.success(pinned ? '已置顶' : '已取消置顶')
  await getSessionList()
}

/** 右上角菜单 */
function handleMenuCommand(command: string) {
  if (command === 'memory') {
    memoryRef.value?.open()
  } else if (command === 'pin' && activeSession.value) {
    handleSessionPin(activeSession.value)
  } else if (command === 'delete' && activeSession.value) {
    handleSessionDelete(activeSession.value)
  }
}

/** 删除会话 */
async function handleSessionDelete(session: AiSessionRespVO) {
  try {
    await message.delConfirm(`确认删除会话「${session.title}」？`)
    await deleteSessionMy(session.id)
    if (session.id === activeSessionId.value) {
      resetSession()
    }
    message.success(t('common.delSuccess'))
    await getSessionList()
  } catch {}
}

// ==================== 输入区：模型、思考档位、联网、附件 ====================

const prompt = ref('')
const attachmentUrls = ref<string[]>([])
const webSearch = ref(false)
const messageInputRef = ref<InstanceType<typeof SessionMessageInput>>()
const memoryRef = ref<InstanceType<typeof SessionMemoryDrawer>>()
const draftModelId = ref<number>() // 新会话（尚未创建）选择的模型
const currentModelId = computed(() =>
  activeSessionId.value ? activeSession.value?.modelId : draftModelId.value
) // 当前选中的会话模型

const chatModelList = ref<AiModelRespVO[]>([]) // 对话模型列表，用于读取思考档位
const reasoningLevel = ref<string>()
const effectiveModel = computed(() => {
  const modelId = currentModelId.value || activeAgent.value?.modelId
  return chatModelList.value.find((item) => item.id === modelId)
}) // 生效模型：会话改选的模型优先，否则 Agent 默认模型
const reasoningLevels = computed(() => getReasoningLevels(effectiveModel.value?.reasoningConfig)) // 生效模型可选的思考档位
/** 回显会话保存的联网开关：切换会话、刷新后以会话为准；新会话（含切换 Agent）默认关闭 */
watch(
  () => [activeAgent.value?.id, activeSession.value?.id, activeSession.value?.webSearch],
  () => {
    webSearch.value = !!activeSession.value?.webSearch
  },
  { immediate: true }
)
/** 回显会话保存的思考档位：为空、不在生效模型的档位里（含切换模型、Agent 后）时使用默认档位 */
watch(
  () => [
    activeAgent.value?.id,
    activeSession.value?.id,
    activeSession.value?.reasoningLevel,
    effectiveModel.value
  ],
  () => {
    reasoningLevel.value = resolveReasoningLevel(
      effectiveModel.value?.reasoningConfig,
      activeSession.value?.reasoningLevel
    )
  },
  { immediate: true }
)

/** 修改联网、思考档位：已有会话立即保存，新会话在创建时一并保存；保存失败时回显会话原值 */
async function handleSettingChange(data: { webSearch?: boolean; reasoningLevel?: string }) {
  if (data.webSearch !== undefined) {
    webSearch.value = data.webSearch
  }
  if (data.reasoningLevel !== undefined) {
    reasoningLevel.value = data.reasoningLevel
  }
  const session = activeSession.value
  if (!session) {
    return
  }
  try {
    await updateSessionMy({ id: session.id, ...data })
    Object.assign(session, data)
  } catch {
    // 只在仍停留在该会话时回滚，且只回滚本次修改的字段；已切到其它会话、新会话时不覆盖它们的设置
    if (activeSessionId.value !== session.id) {
      return
    }
    if (data.webSearch !== undefined) {
      webSearch.value = !!session.webSearch
    }
    if (data.reasoningLevel !== undefined) {
      reasoningLevel.value = resolveReasoningLevel(
        effectiveModel.value?.reasoningConfig,
        session.reasoningLevel
      )
    }
  }
}

/** 修改会话模型：已有会话立即保存，新会话在创建时一并保存 */
async function handleModelChange(modelId?: number) {
  if (!activeSessionId.value || !activeSession.value) {
    draftModelId.value = modelId
    return
  }
  const session = activeSession.value
  await updateSessionModelMy({ id: session.id, modelId })
  // 服务端同时把思考档位恢复为模型默认
  session.modelId = modelId
  session.reasoningLevel = undefined
  message.success(t('common.updateSuccess'))
}

// ==================== 消息 ====================

const messageList = ref<AiSessionMessageItem[]>([])
const messageLoading = ref(false)
const messageListRef = ref<InstanceType<typeof SessionMessageList>>()
const welcomeVisible = computed(
  () =>
    agentList.value.length > 0 &&
    !messageLoading.value &&
    !(activeSessionId.value && messageList.value.length > 0) &&
    !!activeAgent.value
) // 是否展示新会话欢迎区：与模板分支一致，欢迎区与输入框成组居中
let pageActive = true // 页面是否处于激活状态

/** 加载消息列表，自动续传生成中的助手消息 */
async function getSessionMessageList() {
  const sessionId = activeSessionId.value
  if (!sessionId || !pageActive) {
    return
  }
  messageLoading.value = true
  refreshPending = false // 此前收到的更新由本次加载覆盖
  try {
    const list = await getSessionMessageMyList(sessionId)
    // 加载期间切换了会话、离开了页面或已在接收，丢弃结果
    if (sessionId !== activeSessionId.value || !pageActive || streaming.value) {
      return
    }
    messageList.value = keepFinishedSubAgents(list)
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
function hasInterruptedMessage() {
  return messageList.value.some(
    (item) =>
      item.role === AiSessionMessageRoleEnum.ASSISTANT &&
      item.status === AiSessionMessageStatusEnum.GENERATING &&
      item.interrupted
  )
}

// ==================== 后台子 Agent ====================

const FOLLOW_RETRY_INTERVAL_MS = 3000 // 跟随会话意外断开后重连的间隔，单位：毫秒
let followController: AbortController | undefined // 跟随中的连接：回复结束后由正文连接接着跟随，或以最近一条助手消息续传新建
let followSessionId: number | undefined // 跟随中的会话编号
let followIdle = false // 服务端已下发 idle：该会话没有后续，不再跟随，直到发起新的一轮、切换会话或重新激活
let followRetryTimer: ReturnType<typeof setTimeout> | undefined // 意外断开后，回读并重新跟随的定时器
let refreshing = false
let refreshPending = false // 是否有待回读的更新：加载中、回读中、接收中收到的，结束后再回读一次
const sessionUpdate = { version: ref(0), viewers: ref(0) } // 会话更新：提供给子会话抽屉，抽屉不建连接，按它回读
provide(AI_SESSION_UPDATE_KEY, sessionUpdate)

/**
 * 一条 SSE 连接：正文与跟随先后复用同一条，事件交给当前的处理方
 *
 * 根会话的发送、续传：回复结束后仍有后台子 Agent、或可能自动续轮时服务端不关闭，同一连接继续下发子 Agent 结束（subagent_done）
 * 与之后的新回复（stream 带新的助手消息编号，之后照常 delta、part、done），都没有时下发 idle 后关闭
 */
interface SessionConnection {
  controller: AbortController // 连接的中止控制器
  handlers: SessionStreamHandlers // 当前的处理方：接收正文时为正文回调，回复结束后换成跟随回调
  closed: Promise<void> // 连接结束（含失败），不抛出
  settled: boolean // 是否已结束
  streamed: boolean // 是否收到过服务端的 stream 事件：连接建立失败时为 false，不交给跟随
  round?: AbortController // 正在用它接收正文的这一轮的中止控制器
}

/** 打开 SSE 连接：返回后由调用方同步设置 handlers，连接建立后才会回调 */
function openConnection(
  controller: AbortController,
  open: (controller: AbortController, handlers: SessionStreamHandlers) => Promise<void>
): SessionConnection {
  const connection = { controller, settled: false, streamed: false } as SessionConnection
  // 回调都转给 connection.handlers：处理方可随时替换（正文 ⇄ 跟随），连接不变
  connection.closed = open(controller, {
    onEvent: (event) => {
      if (event.event === AiSessionStreamEventEnum.STREAM) {
        connection.streamed = true
      }
      connection.handlers.onEvent(event)
    },
    onError: (error) => connection.handlers.onError(error),
    onClose: () => connection.handlers.onClose()
  })
    // 失败已由 onError 处理；closed 只表示连接结束
    .catch(() => {})
    .finally(() => {
      connection.settled = true
    })
  return connection
}

/** 子 Agent 结束：更新卡片的状态与 Token，不回读消息列表；打开着的子会话抽屉随即回读（多层子 Agent 只在抽屉里展示） */
function applySubAgent(data: any) {
  // 1. 按子会话编号找到卡片，更新状态与 Token
  const sessionId = parseId(data?.sessionId)
  messageList.value.forEach((item) =>
    getSessionSubAgents(item).forEach((subAgent) => {
      if (subAgent.sessionId === sessionId) {
        subAgent.status = data.status
        subAgent.totalTokens = data.totalTokens
      }
    })
  )
  // 2. 通知打开着的子会话抽屉回读
  sessionUpdate.version.value++
}

/**
 * 回读到的消息保留本地已结束的子 Agent 卡片：子 Agent 结束后不会再回到生成中，
 * 发出较早、返回较晚的回读不能把已收到 subagent_done 的卡片退回生成中
 */
function keepFinishedSubAgents<T extends Pick<AiSessionMessageRespVO, 'parts'>>(
  messages: T[]
): T[] {
  // 1. 本地已结束的子 Agent 卡片，按子会话编号
  const finished = new Map(
    messageList.value
      .flatMap((item) => getSessionSubAgents(item))
      .filter(
        (subAgent) =>
          subAgent.status !== undefined && subAgent.status !== AiSessionMessageStatusEnum.GENERATING
      )
      .map((subAgent) => [subAgent.sessionId, subAgent])
  )
  // 2. 回读到的仍是生成中时，沿用本地的终态与 Token
  messages.forEach((message) =>
    getSessionSubAgents(message).forEach((subAgent) => {
      const local = finished.get(subAgent.sessionId)
      if (local && subAgent.status === AiSessionMessageStatusEnum.GENERATING) {
        subAgent.status = local.status
        subAgent.totalTokens = local.totalTokens
      }
    })
  )
  return messages
}

/**
 * 按需跟随会话：空闲时会话里有后台子 Agent 的卡片、或打开着子会话抽屉，以最近一条助手消息续传，同一连接接着接收之后的新回复；
 * 接收正文时由正文连接在回复结束后接着跟随，同一界面最多一条流，多个后台子 Agent 共用这一条
 */
function syncFollow() {
  // 1. 已在跟随当前会话，或服务端已告知没有后续：保持，由服务端结束（不按卡片是否仍在运行断开，续轮占位可能还没创建）
  const sessionId = activeSessionId.value
  if (
    sessionId &&
    pageActive &&
    followSessionId === sessionId &&
    (followController || followIdle)
  ) {
    return
  }
  // 2. 其它会话的跟随、已失活：断开
  stopFollow()
  // 3. 接收中、加载中：由正文连接、加载后的续传接着跟随；没有后台子 Agent 的卡片、也没有打开子会话抽屉时不跟随
  if (
    !sessionId ||
    !pageActive ||
    streaming.value ||
    messageLoading.value ||
    (!messageList.value.some((item) =>
      getSessionSubAgents(item).some((subAgent) => subAgent.background)
    ) &&
      sessionUpdate.viewers.value === 0)
  ) {
    return
  }
  // 4. 以最近一条助手消息为起点续传：已结束的不再追加正文（消息列表已是完整内容），服务端接着转发之后的新回复；
  // 没有助手消息时不建连接
  const anchor = messageList.value
    .slice()
    .reverse()
    .find((item) => item.role === AiSessionMessageRoleEnum.ASSISTANT && item.id > 0)
  if (!anchor) {
    return
  }
  const connection = openConnection(new AbortController(), (controller, handlers) =>
    resumeSessionMessageStream(anchor.id, undefined, controller, handlers)
  )
  connection.handlers = createFollowHandlers(connection, sessionId)
  followController = connection.controller
  followSessionId = sessionId
  followIdle = false
}

/** 回复结束：连接仍开着时交给跟随，同一连接继续接收子 Agent 结束与新的回复 */
function followConnection(connection: SessionConnection, sessionId: number) {
  // 1. 连接没建立、已结束或已中止，页面已失活、切换了会话：不跟随，由调用方按需重新建立
  if (
    !connection.streamed ||
    connection.settled ||
    connection.controller.signal.aborted ||
    !pageActive ||
    sessionId !== activeSessionId.value
  ) {
    return false
  }
  // 2. 断开其它的跟随连接，同一界面最多一条流
  if (followController && followController !== connection.controller) {
    followController.abort()
  }
  // 3. 换成跟随回调，记为当前的跟随
  connection.handlers = createFollowHandlers(connection, sessionId)
  followController = connection.controller
  followSessionId = sessionId
  followIdle = false
  return true
}

/** 跟随会话的 SSE 回调 */
function createFollowHandlers(
  connection: SessionConnection,
  sessionId: number
): SessionStreamHandlers {
  let rejected = false // 会话不存在、无权限等：不再重连
  const isCurrent = () => followController === connection.controller
  return {
    onEvent: (event) => {
      if (!isCurrent()) {
        return
      }
      switch (event.event) {
        // 新的回复（例如自动续轮）：同一连接交给正文接收，结束后再换回跟随。
        // 本地已结束（起点已是完整内容）、已中断接收（续传已达上限）的：不重新接收、不清除中断，其后的事件都属于它，一并忽略
        case AiSessionStreamEventEnum.STREAM: {
          const messageId = parseId(event.data) as number
          const local = messageList.value.find((item) => item.id === messageId)
          if (
            local &&
            (local.status !== AiSessionMessageStatusEnum.GENERATING || local.interrupted)
          ) {
            break
          }
          adoptStream(connection, sessionId, messageId)
          break
        }
        case AiSessionStreamEventEnum.SUBAGENT_DONE:
          applySubAgent(event.data)
          break
        // 没有之后的回复、后台子 Agent 与可能的自动续轮：服务端随即关闭，不再重连。
        // 最终回读一次、以数据库为准：子 Agent 结束可能晚于 idle 送达（关流竞态），也可能有没转发正文的回复；打开着的子会话抽屉回读
        case AiSessionStreamEventEnum.IDLE:
          followIdle = true
          sessionUpdate.version.value++
          refreshPending = true
          refreshSessionMessages()
          break
        // 带事件编号的属于上面忽略的回复；不带的是连接本身被拒绝（校验失败、服务繁忙等）
        case AiSessionStreamEventEnum.ERROR:
          if (!event.id) {
            rejected = true
          }
          break
      }
    },
    onError: (error) => {
      if (isCurrent()) {
        followController = undefined
        // 1. 没有后续、被拒绝：结束，记为没有后续，避免立即重新跟随
        if (followIdle || rejected) {
          followIdle = true
        } else {
          // 2. 意外断开（含 5xx、网络错误、单连接超时）：间隔后先回读消息列表（补上断开期间的子 Agent 结束），
          // 再以最近一条助手消息重新跟随（回读结束时由 syncFollow 发起）
          followSessionId = undefined
          followRetryTimer = setTimeout(() => {
            followRetryTimer = undefined
            if (sessionId === activeSessionId.value && pageActive && !followController) {
              refreshPending = true
              refreshSessionMessages()
            }
          }, FOLLOW_RETRY_INTERVAL_MS)
        }
      }
      throw error
    },
    onClose: () => {
      // 抛出后交给 onError：idle 后的关闭不再重连，其余按意外断开处理
      throw new Error('会话跟随已断开')
    }
  }
}

/** 跟随中收到新的回复（例如自动续轮）：同一连接交给正文接收，从头接收；结束后再换回跟随 */
function adoptStream(connection: SessionConnection, sessionId: number, messageId: number) {
  // 1. 跟随交给正文：只摘下，不断开连接
  followController = undefined
  followSessionId = undefined
  followIdle = false
  if (!messageId || !pageActive || sessionId !== activeSessionId.value) {
    connection.controller.abort()
    return
  }
  // 2. 上一轮还在收尾：摘下，它结束时不再复位接收状态
  if (streamController && streamController === connection.round) {
    streamController = undefined
  }
  // 3. 找到或追加这条助手消息，清掉回读到的部分内容
  let assistantMessage = messageList.value.find((item) => item.id === messageId)
  if (!assistantMessage) {
    messageList.value.push({
      id: messageId,
      sessionId,
      role: AiSessionMessageRoleEnum.ASSISTANT,
      parts: [],
      status: AiSessionMessageStatusEnum.GENERATING,
      createTime: new Date()
    })
    // 取回响应式对象，保证视图更新
    assistantMessage = messageList.value[messageList.value.length - 1]
  }
  Object.assign(assistantMessage, {
    parts: [],
    chunks: undefined,
    webSearchPages: undefined,
    status: AiSessionMessageStatusEnum.GENERATING,
    errorMessage: undefined,
    compacting: false
  })
  scrollToBottom(true)
  // 4. 这一轮的中止控制器：中止时（切换会话、离开页面）断开连接
  const controller = new AbortController()
  controller.signal.addEventListener('abort', () => connection.controller.abort())
  runStream(
    assistantMessage,
    (controller, handlers) =>
      resumeSessionMessageStream(messageId, undefined, controller, handlers),
    controller,
    connection
  ).catch(() => {})
}

/** 断开跟随会话 */
function stopFollow() {
  followController?.abort()
  followController = undefined
  followSessionId = undefined
  followIdle = false
  if (followRetryTimer) {
    clearTimeout(followRetryTimer)
    followRetryTimer = undefined
  }
}

/**
 * 回读消息列表：刷新子 Agent 的卡片；新的回复由跟随连接转发，这里不续传。
 * 合并同一时刻的多次更新：回读中再收到的，结束后再回读一次；加载中、接收中收到的，结束后再回读
 */
async function refreshSessionMessages() {
  const sessionId = activeSessionId.value
  if (refreshing || !sessionId || !pageActive || streaming.value || messageLoading.value) {
    return
  }
  refreshing = true
  refreshPending = false
  // 回读目标：发起时的末尾消息与条数，期间有新的消息（例如很快开始、结束了下一轮）时旧的响应不再整表替换
  const length = messageList.value.length
  const tail = messageList.value[length - 1]
  try {
    const list = await getSessionMessageMyList(sessionId).catch(() => undefined)
    // 回读失败：等下一次更新或重连；期间切换了会话、离开了页面：丢弃，不写到当前会话上
    if (!list || sessionId !== activeSessionId.value || !pageActive) {
      return
    }
    // 期间开始接收或加载、列表已变化：丢弃，以它们的结果为准，结束后再回读一次
    if (
      streaming.value ||
      messageLoading.value ||
      messageList.value.length !== length ||
      messageList.value[length - 1] !== tail
    ) {
      refreshPending = true
      return
    }
    // 失败提示只在 SSE 中给出、不落库：保留本地的；已中断接收（续传已达上限）的仍在生成：保留本地消息，
    // 库里此时只是空占位，不能清掉已收到的内容（含子任务卡片）与中断标记；到终态后照常以服务端为准
    const locals = new Map(messageList.value.map((item) => [item.id, item]))
    messageList.value = keepFinishedSubAgents(list).map((item) => {
      const local = locals.get(item.id)
      if (item.status === AiSessionMessageStatusEnum.FAILED && local?.errorMessage) {
        return {
          ...item,
          errorMessage: local.errorMessage
        }
      }
      if (
        item.status === AiSessionMessageStatusEnum.GENERATING &&
        local?.interrupted &&
        local.status === AiSessionMessageStatusEnum.GENERATING
      ) {
        return local
      }
      return item
    })
  } finally {
    refreshing = false
    // 回读期间收到的更新（含切换后新会话的）：再回读一次；放在 finally 里，丢弃结果、回读失败时同样处理
    if (refreshPending) {
      refreshSessionMessages()
    } else {
      syncFollow()
    }
  }
}

/** 获得最新的生成中的助手消息：服务端自动续轮的回复排在最后 */
function findLatestGeneratingMessage() {
  return messageList.value
    .slice()
    .reverse()
    .find(
      (item) =>
        item.role === AiSessionMessageRoleEnum.ASSISTANT &&
        item.status === AiSessionMessageStatusEnum.GENERATING &&
        item.id > 0
    )
}

// ==================== 来源栏 ====================

const sourceTarget = shallowRef<AiSessionMessageItem>() // 来源栏查看的消息
const sourceType = ref<string>(AiSessionSourceTypeEnum.WEB) // 来源栏查看的来源类型
let sourceTrigger: HTMLElement | undefined // 打开来源栏的入口，关闭后把焦点还给它
/** 来源栏实际展示的消息：消息不在当前列表（切换会话、新会话）时不展示 */
const sourceMessage = computed(() =>
  messageList.value.find((item) => item.id === sourceTarget.value?.id)
)

/** 打开来源栏；再次点击同一入口时收起 */
function handleSourceToggle(item: AiSessionMessageItem, type: string) {
  if (sourceMessage.value?.id === item.id && sourceType.value === type) {
    closeSource()
    return
  }
  sourceTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  workspaceVisible.value = false
  sourceTarget.value = item
  sourceType.value = type
}

const workspaceVisible = ref(false) // 是否展示工作空间
const workspaceRef = ref<InstanceType<typeof SessionWorkspace>>()
const workspaceEnabled = computed(
  () => !!(activeAgent.value?.sandboxConfigId || activeSession.value?.sandboxInstanceId)
) // 是否提供工作空间：Agent 开启了代码沙箱，或会话已有沙箱实例

/** 打开、收起工作空间；打开时收起来源栏 */
function toggleWorkspace() {
  workspaceVisible.value = !workspaceVisible.value
  if (workspaceVisible.value) {
    closeSource()
  }
}

/** 刷新工作空间：工具执行结束、一轮回复结束后调用，合并短时间内的多次 */
const refreshWorkspace = useDebounceFn(() => workspaceRef.value?.refresh(), 800)

/** 关闭来源栏 */
function closeSource() {
  sourceTarget.value = undefined
  sourceTrigger?.focus({ preventScroll: true })
  sourceTrigger = undefined
}

/** 滚动到底部 */
async function scrollToBottom(force = false) {
  await nextTick()
  messageListRef.value?.scrollToBottom(force)
}

// ==================== 发送与流式接收 ====================

const streaming = ref(false)
/** 一轮回复结束：刷新工作空间 */
watch(streaming, (value, oldValue) => {
  if (oldValue && !value) {
    refreshWorkspace()
  }
})
const stopRequested = ref(false) // 是否已点击停止，等待服务端终态
const compacting = ref(false) // 是否正在整理上下文：此时点停止，要等整理结束后才生效
let stopSubmitted = false
let stopTimer: ReturnType<typeof setTimeout> | undefined // 停止等待的定时器
let streamController: AbortController | undefined // 当前这一轮的 SSE 中止控制器：一次发送或续传（含断线重连）固定用同一个，切换 Agent、会话或离开页面时中止并摘下
let streamingMessage: AiSessionMessageItem | undefined // 当前接收的助手消息

/** 是否仍是当前这一轮：控制器被摘下或换成新的一轮后，旧一轮的回调全部丢弃，不写到新的会话上。比较的是本页的 streamController，所以留在页面里 */
function isCurrentStream(controller: AbortController) {
  return streamController === controller
}

/** 发送预设问题 */
function sendPresetQuestion(question: string) {
  prompt.value = question
  sendMessage()
}

/** 取用户消息附件的地址（后端返回的是临时地址，发送时由后端校验并规范化）；没有可用地址的附件不重发 */
function getAttachmentUrls(userMessage: AiSessionMessageItem): string[] | undefined {
  const urls = (userMessage.attachments || [])
    .map((item) => item.url)
    .filter((url): url is string => !!url)
  return urls.length > 0 ? urls : undefined
}

/** 重新生成：用上一条用户消息的内容追加新一轮 */
function handleRegenerate(assistantMessage: AiSessionMessageItem) {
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
function handleEditResend(userMessage: AiSessionMessageItem) {
  prompt.value = getSessionMessageText(userMessage)
  attachmentUrls.value = getAttachmentUrls(userMessage) || []
  nextTick(() => messageInputRef.value?.focus())
}

/** 发送消息：输入区提交、预设问题、重新生成的统一入口；override 用于重新生成，使用指定的内容与附件 */
async function sendMessage(override?: { content: string; attachments?: string[] }) {
  // 1. 校验
  const content = (override ? override.content : prompt.value).trim()
  if (!content) {
    message.warning('请输入你的问题')
    return
  }
  if (streaming.value || !activeAgentId.value) {
    return
  }
  // 提交回答并同步会话消息期间与普通发送互斥，避免同一会话并行生成。
  // 待回答、未提交的提问不拦截：可以直接发送新消息，相当于跳过提问，之后它只按文本回放、不回放 tool call
  if (answering.value) {
    message.warning('正在提交回答，请稍候再发送')
    return
  }
  // 附件仍在上传时不发送，避免本轮漏带、下一轮误带
  if (!override && messageInputRef.value?.uploading) {
    message.warning('附件上传中，请稍候再发送')
    return
  }
  // 本次发送固定用一个中止控制器，一直用到这一轮接收结束
  const controller = new AbortController()
  streamController = controller
  // 会话已创建、但列表没加载到它（例如创建后列表加载失败）：先重新加载，按会话保存的模型、设置回显后再发送；
  // 仍失败时保留输入，不再新建会话。加载期间切换了会话、Agent 时不再发送
  if (activeSessionId.value && !activeSession.value) {
    streaming.value = true // 防止重复发送
    try {
      await getSessionList()
      await nextTick() // 等设置回显
    } catch {
      // 加载失败：下面按没有找到会话结束
    } finally {
      if (isCurrentStream(controller)) {
        streaming.value = false
      }
    }
    if (!isCurrentStream(controller)) {
      return
    }
    if (!activeSession.value) {
      streamController = undefined
      return
    }
  }
  // 本轮设置：发送时的联网（需 Agent 开启）、思考档位；新会话创建时一并保存，默认档位不保存，跟随模型默认
  const settings = {
    webSearch: webSearch.value && !!activeAgent.value?.webSearchEnabled,
    reasoningLevel: reasoningLevels.value.length > 0 ? reasoningLevel.value : undefined
  }
  const defaultLevel =
    settings.reasoningLevel === resolveReasoningLevel(effectiveModel.value?.reasoningConfig)
  // 上一条回复仍在生成（例如连接中断后，停止还要等整理上下文结束才生效）：先回读终态；
  // 仍在生成时不发送、输入的内容原样保留，并恢复接收，等它结束后由用户自己再发
  const generatingMessage = messageList.value.find(
    (item) =>
      item.role === AiSessionMessageRoleEnum.ASSISTANT &&
      item.status === AiSessionMessageStatusEnum.GENERATING &&
      item.id > 0
  )
  if (generatingMessage) {
    streaming.value = true // 防止重复发送
    try {
      await reconcileMessage(generatingMessage, controller)
    } finally {
      if (isCurrentStream(controller)) {
        streaming.value = false
      }
    }
    if (!isCurrentStream(controller)) {
      return
    }
    // 它已结束时，回读可能带回服务端自动续轮、仍在生成的回复，同样等它结束
    const latestGenerating = findLatestGeneratingMessage()
    if (latestGenerating) {
      message.warning('上一条回复仍在生成，请等它结束或停止后再发送')
      resumeMessage(latestGenerating).catch(() => {})
      return
    }
  }

  // 2. 新会话时，先创建会话
  if (!activeSessionId.value) {
    streaming.value = true // 防止重复发送
    try {
      // 新会话选择的模型、联网、思考档位随创建一并保存
      const sessionId = await createSessionMy({
        agentId: activeAgentId.value,
        modelId: draftModelId.value,
        webSearch: settings.webSearch,
        reasoningLevel: defaultLevel ? undefined : settings.reasoningLevel
      })
      // 创建期间切换了 Agent 或会话，不再发送
      if (!isCurrentStream(controller)) {
        return
      }
      activeSessionId.value = sessionId
      await getSessionList()
    } catch {
      // 创建失败：本次发送结束。先复位接收状态再摘下控制器，摘下之后 finally 里就不再认作当前这一轮
      if (isCurrentStream(controller)) {
        streaming.value = false
        streamController = undefined
      }
      return
    } finally {
      // 已切换时，接收状态归新的 Agent、会话所有，不再复位
      if (isCurrentStream(controller)) {
        streaming.value = false
      }
    }
    if (!isCurrentStream(controller)) {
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
  await runStream(
    assistantMessage,
    (controller, handlers) =>
      sendSessionMessageStream(
        {
          sessionId,
          content,
          webSearch: settings.webSearch,
          attachmentUrls: attachments,
          reasoningLevel: settings.reasoningLevel
        },
        controller,
        handlers
      ),
    controller
  )

  // 5. 本轮没有被受理（始终没有收到消息编号，例如被服务端拒绝、网络失败）：撤回两条临时消息，
  // 把内容和附件还给输入框，由用户决定是否重发；不排队、不自动补发
  const index = messageList.value.indexOf(assistantMessage)
  if (assistantMessage.id > 0 || index < 1 || sessionId !== activeSessionId.value) {
    return
  }
  const rejected = assistantMessage.status === AiSessionMessageStatusEnum.FAILED // 服务端明确拒绝
  messageList.value.splice(index - 1, 2)
  if (!override && !prompt.value && attachmentUrls.value.length === 0) {
    prompt.value = content
    attachmentUrls.value = attachments || []
  }
  message.error(
    `${(rejected && assistantMessage.errorMessage) || '发送失败'}${override ? '' : '，输入的内容已保留'}`
  )
  // 以服务端为准重新加载消息列表：其它页面发起的、或其实已被受理的生成中回复会出现并自动续传
  getSessionMessageList().catch(() => {})
}

/** 回答提问的参数：逐题回答或跳过；续接的模型、联网、思考档位由服务端按本轮原提问的快照还原 */
function buildAnswerData(
  askMessage: AiSessionMessageItem,
  ask: SessionMessageAsk,
  answers: AiSessionMessageAnswerReqVO['answers']
) {
  return {
    messageId: askMessage.id,
    toolCallId: ask.toolCallId,
    answers
  }
}

const answeringMessageIds = reactive(new Map<number, number>()) // 会话编号 → 正在提交回答的助手消息编号：各会话互不覆盖
const answeringMessageId = computed(() =>
  activeSessionId.value ? answeringMessageIds.get(activeSessionId.value) : undefined
) // 当前会话正在提交回答的助手消息编号
/** 当前会话是否正在提交回答：与发送、重新生成互斥；切到其它会话不受影响 */
const answering = computed(() => answeringMessageId.value !== undefined)

const confirmingTool = ref<{ messageId: number; partId: string }>() // 正在提交确认的工具调用

/** 允许、拒绝待确认的工具调用：与回答提问一样登记决定并取得续接消息，允许时续接先执行工具，再接收之后的回复 */
async function handleToolConfirm(
  toolMessage: AiSessionMessageItem,
  part: SessionMessagePart,
  approved: boolean
) {
  if (confirmingTool.value) {
    return
  }
  confirmingTool.value = { messageId: toolMessage.id, partId: part.id }
  try {
    await submitAndContinue(
      toolMessage,
      () =>
        confirmSessionMessageTool({ messageId: toolMessage.id, partId: part.id, approved }, true),
      '确认提交失败，请稍后重试',
      (continuationMessageId) => {
        if (part.toolCall?.ask) {
          part.toolCall.ask.continuationMessageId = continuationMessageId
        }
      }
    )
  } finally {
    confirmingTool.value = undefined
  }
}

/** 回答（或跳过）提问 */
function handleAnswer(
  askMessage: AiSessionMessageItem,
  ask: SessionMessageAsk,
  answers: AiSessionMessageAnswerReqVO['answers']
) {
  return submitAndContinue(
    askMessage,
    () => answerSessionMessage(buildAnswerData(askMessage, ask, answers), true),
    '回答提交失败，请稍后重试',
    (continuationMessageId) => (ask.continuationMessageId = continuationMessageId)
  )
}

/**
 * 提交回答、工具确认并续接：普通请求登记 → 回读消息列表，以服务端保存的为准 → 复用续传接口接收续接消息的流式结果
 *
 * 1. 提交失败时保持待回答、待确认，可直接重试；已保存但投递失败时，重试会重新投递同一条续接消息
 * 2. 重复提交（上次响应丢失、另一个页面已处理）时服务端不改写，所以不用本次填写的内容展示
 * 3. 提交期间切换了会话：不提示、不改动当前会话，切回时以服务端为准加载
 *
 * @param askMessage 提问、待确认工具所在的助手消息
 * @param submit 提交，返回续接消息编号
 * @param failMessage 提交失败、没有错误信息时的提示
 * @param onListFail 回读失败时记下续接消息编号
 */
async function submitAndContinue(
  askMessage: AiSessionMessageItem,
  submit: () => Promise<number>,
  failMessage: string,
  onListFail: (continuationMessageId: number) => void
) {
  if (streaming.value || answering.value || !activeSessionId.value) {
    return
  }
  const sessionId = activeSessionId.value
  // 提交、回读期间本会话一直互斥，直到开始接收（runStream 同步置 streaming）
  answeringMessageIds.set(sessionId, askMessage.id)
  let continuation: AiSessionMessageItem | undefined
  try {
    // 1. 提交
    let continuationMessageId: number
    try {
      continuationMessageId = await submit()
    } catch (error: any) {
      if (sessionId === activeSessionId.value) {
        message.error(error?.message || failMessage)
      }
      return
    }

    // 2. 回读消息列表：提问、确认以服务端保存的展示，续接消息以服务端状态为准
    const list = await getSessionMessageMyList(sessionId).catch(() => undefined)
    // 已切换会话，或期间已有接收（例如切回会话时已自动续传）
    if (sessionId !== activeSessionId.value || streaming.value) {
      return
    }
    if (list) {
      messageList.value = keepFinishedSubAgents(list)
    } else {
      // 回读失败：只记下续接消息，不用本次填写的内容（重复提交时服务端保留的是先前的），等会话回读时同步
      onListFail(continuationMessageId)
    }
    continuation = messageList.value.find((item) => item.id === continuationMessageId)
    if (!continuation) {
      messageList.value.push({
        id: continuationMessageId,
        sessionId,
        role: AiSessionMessageRoleEnum.ASSISTANT,
        parts: [],
        status: AiSessionMessageStatusEnum.GENERATING,
        createTime: new Date()
      })
      // 取回响应式对象，保证视图更新
      continuation = messageList.value[messageList.value.length - 1]
    }
    scrollToBottom(true)
  } finally {
    // 只复位本会话本次提交的标记，不影响其它会话发起的提交
    if (answeringMessageIds.get(sessionId) === askMessage.id) {
      answeringMessageIds.delete(sessionId)
    }
  }

  // 3. 续接仍在生成：走续传接口，从头接收；已结束的（另一个页面已续接完）直接展示
  if (continuation?.status !== AiSessionMessageStatusEnum.GENERATING) {
    return
  }
  // 提交返回时已离开页面：不在后台打开连接，标记中断，再次激活时以消息列表为准重新加载并续传
  if (!pageActive) {
    continuation.interrupted = true
    return
  }
  const target = continuation
  await runStream(target, (controller, handlers) =>
    resumeSessionMessageStream(target.id, undefined, controller, handlers)
  )
}

/** 续传助手消息 */
async function resumeMessage(assistantMessage: AiSessionMessageItem) {
  assistantMessage.parts = []
  assistantMessage.chunks = undefined
  assistantMessage.webSearchPages = undefined
  assistantMessage.interrupted = false
  assistantMessage.compacting = false
  // 回答提问、确认工具的续接消息：续传前再次提交同一回答、决定（服务端不改写），还没开始执行（投递失败、提交后中断）时重新投递同一条；
  // 失败不影响续传，由续传接口的任务丢失检查兜底
  const askMessage = messageList.value.find(
    (item) => getSessionMessageAsk(item)?.continuationMessageId === assistantMessage.id
  )
  const askPart = askMessage?.parts?.find((part) => part.toolCall?.ask)
  const ask = askPart?.toolCall?.ask
  await runStream(assistantMessage, async (controller, handlers) => {
    if (askMessage && ask?.confirm && ask.approved != null) {
      await confirmSessionMessageTool(
        { messageId: askMessage.id, partId: askPart!.id, approved: ask.approved },
        true
      ).catch(() => {})
      if (controller.signal.aborted) {
        return
      }
    } else if (askMessage && ask?.answers?.length) {
      await answerSessionMessage(buildAnswerData(askMessage, ask, ask.answers), true).catch(
        () => {}
      )
      if (controller.signal.aborted) {
        return
      }
    }
    return await resumeSessionMessageStream(assistantMessage.id, undefined, controller, handlers)
  })
}

/**
 * 执行流式接收，意外断线时自动续传；controller 是这一轮的中止控制器，发送时沿用发送的，续传时新建。
 * 回复到终态即结束这一轮、恢复输入；连接仍开着时交给跟随，同一连接继续接收子 Agent 结束与新的回复
 *
 * @param adopted 跟随中收到新的回复时，沿用的连接；为空时按 open 新建
 */
async function runStream(
  assistantMessage: AiSessionMessageItem,
  open: (controller: AbortController, handlers: SessionStreamHandlers) => Promise<void>,
  controller = new AbortController(),
  adopted?: SessionConnection
) {
  // 同一界面最多一条流：打开正文前先断开跟随会话（沿用的连接已由 adoptStream 摘下，不会断开）
  stopFollow()
  // 换上这一轮的控制器：上一轮还在时先中止，它的回调从此全部丢弃
  if (!isCurrentStream(controller)) {
    streamController?.abort()
    streamController = controller
  }
  resetStop()
  compacting.value = false
  streaming.value = true
  streamingMessage = assistantMessage
  // 流状态
  const state: StreamState = {
    messageId: assistantMessage.id > 0 ? assistantMessage.id : undefined,
    lastEventId: undefined,
    finished: false
  }
  const handlers = createStreamHandlers(assistantMessage, state, controller)
  // 当前的连接：沿用时同步换上正文回调，之后同一批到达的增量不会落到跟随上
  let connection = adopted
  if (connection) {
    connection.handlers = handlers
    connection.round = controller
  }
  // 回复到终态：结束这一轮；连接仍开着时交给跟随
  let followed = false // 连接是否已交给跟随
  let endRound = () => {}
  const roundEnded = new Promise<void>((resolve) => (endRound = resolve))
  state.onFinished = () => {
    followed = !!connection && followConnection(connection, assistantMessage.sessionId)
    endRound()
  }
  let opener = open
  let attempts = 0 // 连续没有收到新事件的续传次数
  let confirmed = false // 数据库是否已确认终态
  let current = false // 结束时是否仍是当前这一轮
  try {
    while (true) {
      // 异常已在 openConnection 中吞掉，交给下方续传判断
      if (!connection) {
        connection = openConnection(controller, opener)
        connection.handlers = handlers
        connection.round = controller
      }
      const fromEventId = state.lastEventId // 本次连接开始时的续传位置
      await Promise.race([connection.closed, roundEnded])
      if (!state.finished) {
        connection = undefined
      }
      // 已切换会话或离开页面
      if (!isCurrentStream(controller)) {
        break
      }
      // 已收到终态：不再续传
      if (state.finished) {
        break
      }
      // 服务端已下发 idle、这一条却没有终态（例如续传位置已是终帧）：不当作断线续传，回读数据库终态收尾
      if (state.idle) {
        confirmed = await reconcileMessage(assistantMessage, controller)
        if (
          !confirmed &&
          isCurrentStream(controller) &&
          assistantMessage.status === AiSessionMessageStatusEnum.GENERATING
        ) {
          assistantMessage.interrupted = true
          message.warning('连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看')
        }
        break
      }
      // 已请求停止：先回读终态。已终态时结束；仍在生成时（例如停止要等整理上下文结束才生效，期间连接断开）
      // 继续续传，等服务端终态，避免本地放开发送、服务端却还在生成
      if (stopRequested.value) {
        confirmed = await reconcileMessage(assistantMessage, controller)
        if (
          !isCurrentStream(controller) ||
          confirmed ||
          assistantMessage.status !== AiSessionMessageStatusEnum.GENERATING
        ) {
          break
        }
      }
      // 没有消息编号：本轮没有被受理，由发送方撤回并保留草稿
      if (!state.messageId) {
        break
      }
      // 本次连接收到了续传位置之后的事件：生成仍在前进（例如单次连接到期由服务端关闭），续传次数清零。
      // stream、空闲 ping 不带事件编号，同编号、旧编号也不算前进，建连即失败、读取连续失败仍按上限放弃
      if (isStreamEventAfter(state.lastEventId, fromEventId)) {
        attempts = 0
      }
      // 已达续传上限
      if (attempts >= MAX_RESUME_ATTEMPTS) {
        assistantMessage.interrupted = true
        message.warning(
          stopRequested.value
            ? '连接已中断，停止结果尚未确认，请稍后重新打开该会话查看'
            : '连接已中断，可稍后重新打开该会话继续查看'
        )
        break
      }
      attempts++
      await new Promise((resolve) => setTimeout(resolve, RESUME_DELAY_MS * attempts))
      // 等待期间被停止
      if (!isCurrentStream(controller)) {
        break
      }
      const messageId = state.messageId
      opener = (controller, handlers) =>
        resumeSessionMessageStream(messageId, state.lastEventId, controller, handlers)
    }
    // 已到终态、没有交给跟随（例如已切换会话）：断开仍开着的连接
    if (connection && !followed) {
      connection.controller.abort()
    }
  } finally {
    // 仍是当前这一轮时才复位
    current = isCurrentStream(controller)
    if (current) {
      resetStop()
      assistantMessage.compacting = false
      compacting.value = false
      streaming.value = false
      streamController = undefined
      streamingMessage = undefined
    }
  }
  // 收到终态：输入已放开，再回读数据库终态，不阻塞下一轮发送、回答；已请求停止、断线的情况在上面的循环里回读
  if (state.finished && !confirmed && state.messageId) {
    finishMessage(assistantMessage)
  }
  // 服务端自动续轮的回复由跟随连接转发（stream 带新的助手消息编号），这里不再续传
  if ((state.finished || confirmed) && current) {
    await scrollToBottom()
    await getSessionList()
  }
}

/**
 * 回复收到终态后回读数据库：以数据库为准替换这一条（最终的分块、用量），补上本轮的摘要卡，避免把传输层的 error 当作生成结束。
 * 只作用于这条消息，之后的回复由跟随连接转发；回读期间切换了会话、它又开始接收时丢弃，不覆盖新的一轮
 */
async function finishMessage(assistantMessage: AiSessionMessageItem) {
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  if (
    !list ||
    streamingMessage === assistantMessage ||
    assistantMessage.sessionId !== activeSessionId.value ||
    !messageList.value.includes(assistantMessage)
  ) {
    return
  }
  mergeSummaryMessages(assistantMessage, list)
  const saved = list.find((item) => item.id === assistantMessage.id)
  if (!saved) {
    return
  }
  // 服务端仍在生成（例如传输层 error）：标记中断，由重新打开会话时续传
  if (saved.status === AiSessionMessageStatusEnum.GENERATING) {
    if (!assistantMessage.interrupted) {
      Object.assign(assistantMessage, {
        status: saved.status,
        errorMessage: undefined,
        interrupted: true
      })
      message.warning('连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看')
    }
    return
  }
  // 库中已失败：保留本轮 SSE 给出的失败提示（如“上下文过长”），它不落库；已完成、已停止时清除
  const errorMessage =
    saved.status === AiSessionMessageStatusEnum.FAILED ? assistantMessage.errorMessage : undefined
  Object.assign(assistantMessage, keepFinishedSubAgents([saved])[0], {
    interrupted: false,
    errorMessage
  })
}

/** 一轮流式接收的状态 */
interface StreamState {
  messageId?: number // 助手消息编号
  lastEventId?: string // 已收到的最后一个事件编号，用于续传
  finished: boolean // 是否已收到终态
  idle?: boolean // 是否未收到终态就收到 idle：服务端没有后续，连接随即关闭
  onFinished?: () => void // 收到终态时的回调：结束这一轮
}

/** 事件编号（Redis 结果流条目编号「毫秒时间戳-序号」）是否晚于续传位置；续传位置为空时，合法编号即晚于；无法解析的不算晚于 */
function isStreamEventAfter(eventId: string | undefined, fromEventId: string | undefined) {
  const parse = (id?: string): number[] =>
    id && /^\d+-\d+$/.test(id) ? id.split('-').map(Number) : []
  const [time, sequence] = parse(eventId)
  if (time === undefined || sequence === undefined) {
    return false
  }
  if (!fromEventId) {
    return true
  }
  const [fromTime, fromSequence] = parse(fromEventId)
  if (fromTime === undefined || fromSequence === undefined) {
    return false
  }
  return time > fromTime || (time === fromTime && sequence > fromSequence)
}

/** 创建 SSE 回调 */
function createStreamHandlers(
  assistantMessage: AiSessionMessageItem,
  state: StreamState,
  controller: AbortController
): SessionStreamHandlers {
  return {
    onEvent: (event) => {
      // 已切换、已到终态（连接没有交给跟随时，之后的事件不属于这条消息）：丢弃
      if (!isCurrentStream(controller) || state.finished) {
        return
      }
      // 有编号的事件只处理晚于游标的，旧号、同号是重放：丢弃
      if (event.id) {
        if (!isStreamEventAfter(event.id, state.lastEventId)) {
          return
        }
        state.lastEventId = event.id
      }
      switch (event.event) {
        // 助手消息编号
        case AiSessionStreamEventEnum.STREAM:
          state.messageId = parseId(event.data) as number
          assistantMessage.id = state.messageId
          // 消息落库前点击了停止，此时再提交
          if (stopRequested.value) {
            submitStop(controller)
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
          // 工具执行结束：可能写了文件，刷新工作空间
          if (part.toolCall && part.toolCall.status !== AiToolCallStatusEnum.RUNNING) {
            refreshWorkspace()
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
        // 上下文压缩：开始时显示进度、停止不可用；结束时清除进度，摘要成功落库时把摘要卡接到本轮回复之后
        case AiSessionStreamEventEnum.COMPACTION: {
          const started = event.data?.status === AiSessionCompactionStatusEnum.STARTED
          assistantMessage.compacting = started
          compacting.value = started
          if (!started && event.data?.summaryMessageId) {
            appendSummaryMessage(assistantMessage, parseId(event.data.summaryMessageId) as number)
          }
          break
        }
        // 终态：生成结束
        case AiSessionStreamEventEnum.DONE:
          state.finished = true
          assistantMessage.compacting = false
          compacting.value = false
          clearStopTimer()
          // 终态随 done 同步写上（含已请求停止的「已停止」）：同一批到达的下一条回复会立即接手连接，不能等回读
          if (assistantMessage.status === AiSessionMessageStatusEnum.GENERATING) {
            assistantMessage.status =
              event.data?.status ??
              (stopRequested.value
                ? AiSessionMessageStatusEnum.STOPPED
                : AiSessionMessageStatusEnum.SUCCESS)
          }
          state.onFinished?.()
          break
        // 终态：生成失败（网关、服务暂不可用的 5xx 不下发 error，按断线走续传退避）
        case AiSessionStreamEventEnum.ERROR:
          state.finished = true
          assistantMessage.compacting = false
          compacting.value = false
          clearStopTimer()
          assistantMessage.status = AiSessionMessageStatusEnum.FAILED
          assistantMessage.errorMessage = event.data ? String(event.data) : undefined
          state.onFinished?.()
          break
        // 没有后续（这一条没有终态时才会收到）：服务端随即关闭；由 runStream 回读收尾，之后不再跟随
        case AiSessionStreamEventEnum.IDLE:
          state.idle = true
          followSessionId = assistantMessage.sessionId
          followIdle = true
          break
        // 子 Agent 结束（例如本轮同步执行的）：不带事件编号，不影响续传位置；更新卡片，子会话抽屉随即回读
        case AiSessionStreamEventEnum.SUBAGENT_DONE:
          applySubAgent(event.data)
          break
        // 其它事件：忽略
      }
    },
    onError: (error) => {
      // 抛出异常，终止 fetch-event-source 的自动重试
      throw error
    },
    onClose: () => {}
  }
}

/** 读取摘要消息并接到本轮回复之后：摘要正文不走流，从消息列表读取；已在列表中时不重复读取 */
async function appendSummaryMessage(
  assistantMessage: AiSessionMessageItem,
  summaryMessageId: number
) {
  if (!summaryMessageId || messageList.value.some((item) => item.id === summaryMessageId)) {
    return
  }
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  mergeSummaryMessages(assistantMessage, list)
  scrollToBottom()
}

/**
 * 把同一轮的摘要卡接到助手回复之后：摘要按真实的消息顺序，紧跟在触发它的那一轮回复之后，按摘要编号去重
 *
 * 只看当前会话、且该助手消息仍在列表中，不看是否仍是当前这一轮接收：同一会话很快开始下一轮时，上一轮的摘要卡也不会漏掉
 */
function mergeSummaryMessages(
  assistantMessage: AiSessionMessageItem,
  list?: AiSessionMessageRespVO[]
) {
  const start = list?.findIndex((item) => item.id === assistantMessage.id) ?? -1
  let index = messageList.value.findIndex((item) => item === assistantMessage)
  if (!list || start < 0 || index < 0 || assistantMessage.sessionId !== activeSessionId.value) {
    return
  }
  for (let i = start + 1; i < list.length && isSessionSummaryMessage(list[i]); i++) {
    const summary = list[i]
    const existIndex = messageList.value.findIndex((item) => item.id === summary.id)
    if (existIndex >= 0) {
      index = Math.max(index, existIndex)
      continue
    }
    messageList.value.splice(++index, 0, summary)
  }
}

/** 回读数据库中的助手消息：已终态时以数据库为准；仍在生成时只同步状态，保留已收到的内容 */
async function reconcileMessage(
  assistantMessage: AiSessionMessageItem,
  controller: AbortController
) {
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  // 顺带补上本轮的摘要卡：finished 事件丢失时也能在终态回读时出现
  mergeSummaryMessages(assistantMessage, list)
  const saved = list?.find((item) => item.id === assistantMessage.id)
  if (!isCurrentStream(controller) || !saved) {
    return false
  }
  if (saved.status === AiSessionMessageStatusEnum.GENERATING) {
    // 例如传输层 ERROR：服务端仍在生成，恢复为可续传
    assistantMessage.status = saved.status
    assistantMessage.errorMessage = undefined
    return false
  }
  // 库中已失败：保留本轮 SSE 给出的失败提示（如“上下文过长”），它不落库；已完成、已停止时清除
  const errorMessage =
    saved.status === AiSessionMessageStatusEnum.FAILED ? assistantMessage.errorMessage : undefined
  Object.assign(assistantMessage, keepFinishedSubAgents([saved])[0], {
    interrupted: false,
    errorMessage
  })
  // 已终态：服务端自动续轮的回复可能在本轮结束前就已创建（甚至已结束），一并接上
  mergeFollowingMessages(assistantMessage, list)
  return true
}

/** 把列表中排在助手回复之后、本地还没有的消息接到列表末尾：只看当前会话、且该助手消息仍在列表中 */
function mergeFollowingMessages(
  assistantMessage: AiSessionMessageItem,
  list?: AiSessionMessageRespVO[]
) {
  // 1. 助手消息不在回读的列表中、已切换会话、已不在本地列表中（例如已被回读替换）：不合并
  const start = list?.findIndex((item) => item.id === assistantMessage.id) ?? -1
  if (
    !list ||
    start < 0 ||
    assistantMessage.sessionId !== activeSessionId.value ||
    !messageList.value.some((item) => item === assistantMessage)
  ) {
    return
  }
  // 2. 接上排在它之后、本地还没有的消息（例如自动续轮的回复、摘要），已有的保持本地对象不动
  const ids = new Set(messageList.value.map((item) => item.id))
  messageList.value.push(...list.slice(start + 1).filter((item) => !ids.has(item.id)))
}

/** 停止接收：切换会话、离开页面时使用，服务端继续生成 */
function stopStream() {
  messageLoading.value = false
  if (streamingMessage?.status === AiSessionMessageStatusEnum.GENERATING) {
    streamingMessage.interrupted = true
  }
  if (streamingMessage) {
    streamingMessage.compacting = false
  }
  compacting.value = false
  resetStop()
  streamController?.abort()
  streamController = undefined
  streamingMessage = undefined
  streaming.value = false
}

/** 停止生成：消息落库前点击时先记录，收到 stream 事件后再提交 */
function handleStop() {
  const assistantMessage = streamingMessage
  const controller = streamController
  // 正在整理上下文时照常提交：服务端记下停止，整理结束后再停止本轮
  if (
    stopRequested.value ||
    !assistantMessage ||
    !controller ||
    assistantMessage.status !== AiSessionMessageStatusEnum.GENERATING
  ) {
    return
  }
  stopRequested.value = true
  if (assistantMessage.id > 0) {
    submitStop(controller)
    return
  }
  stopTimer = setTimeout(() => {
    stopTimer = undefined
    if (isCurrentStream(controller) && stopRequested.value && !stopSubmitted) {
      message.warning('消息尚未提交，停止请求等待中，请勿重复发送')
    }
  }, STOP_CONFIRM_DELAY_MS)
}

/** 提交停止请求，继续接收 SSE 直到服务端终态 */
async function submitStop(controller: AbortController) {
  const assistantMessage = streamingMessage
  if (!isCurrentStream(controller) || !assistantMessage || stopSubmitted) {
    return
  }
  stopSubmitted = true
  clearStopTimer()
  try {
    await stopSessionMessageMy(assistantMessage.id)
  } catch (error) {
    if (isCurrentStream(controller) && stopRequested.value) {
      resetStop()
      // 停止请求以 silent 发出，失败只在这里提示一次：服务端给出明确原因（例如正在整理上下文）时直接展示
      message.error(
        error instanceof SilentRequestError && error.message
          ? error.message
          : '停止失败，本次生成仍在继续，请重试'
      )
    }
    return
  }
  if (!isCurrentStream(controller) || !stopRequested.value) {
    return
  }
  // 长时间未收到终态时，回读确认
  stopTimer = setTimeout(() => confirmStop(assistantMessage, controller), STOP_CONFIRM_DELAY_MS)
}

/** 确认停止结果：数据库已终态时关闭连接，由 runStream 收尾 */
async function confirmStop(assistantMessage: AiSessionMessageItem, controller: AbortController) {
  stopTimer = undefined
  const confirmed = await reconcileMessage(assistantMessage, controller)
  if (!isCurrentStream(controller) || !stopRequested.value) {
    return
  }
  if (confirmed) {
    streamController?.abort()
  } else if (compacting.value) {
    // 正在整理上下文：停止要等整理结束后才生效，继续等待，不提示
    stopTimer = setTimeout(() => confirmStop(assistantMessage, controller), STOP_CONFIRM_DELAY_MS)
  } else {
    message.warning('停止请求已提交，仍在等待服务端确认，可稍后重新打开该会话查看')
  }
}

/** 复位停止状态 */
function resetStop() {
  stopRequested.value = false
  stopSubmitted = false
  clearStopTimer()
}

/** 清除停止等待的定时器 */
function clearStopTimer() {
  if (stopTimer) {
    clearTimeout(stopTimer)
    stopTimer = undefined
  }
}

// ==================== 初始化 ====================

let initialized = false

// ==================== 首页明确打开 ====================

const OPEN_QUERY_KEY = 'open' // 一次性参数：首页「新建会话」「继续会话」「从 Agent 开始」时携带
const viewKey = route.fullPath // 本实例的缓存 key
let pendingOpen = false // 是否有待处理的明确打开
cachedViewKeys.add(viewKey)

/**
 * 进入会话页前去掉一次性参数，标签页与缓存 key 保持不变：
 * 1. 目标正是本实例：记下待处理，激活后由 handleOpen 重新定位
 * 2. 目标是其它已缓存实例：交给该实例的守卫处理
 * 3. 目标未缓存：直接进入，由新实例在 onMounted 中按 query 初始化
 */
const removeOpenGuard = beforeEach((to) => {
  if (to.name !== 'AiSession' || to.query[OPEN_QUERY_KEY] === undefined) {
    return true
  }
  const query = { ...to.query }
  delete query[OPEN_QUERY_KEY]
  const target = { path: to.path, query, hash: to.hash }
  const targetKey = resolve(target).fullPath
  if (targetKey === viewKey) {
    pendingOpen = true
    return target
  }
  return cachedViewKeys.has(targetKey) ? true : target
})

/** 明确打开：按本页 query 定位到指定会话、指定 Agent 的新会话；都没有时进入新会话 */
async function handleOpen() {
  const sessionId = parseId(route.query.id)
  if (sessionId) {
    await getSessionList() // 会话可能已在其它页面新建或删除
    if (sessionList.value.some((item) => item.id === sessionId)) {
      await selectSession(sessionId)
    } else {
      message.warning('指定的会话不存在或已被删除')
    }
    return
  }
  const agentId = parseId(route.query.agentId)
  if (agentId) {
    await getAgentList() // Agent 可能已新建、关闭或删除
    if (agentList.value.some((item) => item.id === agentId)) {
      selectAgent(agentId)
    } else {
      message.warning('指定的 Agent 不存在、已关闭或已被删除')
    }
    return
  }
  if (activeSessionId.value) {
    handleNewSession()
  }
}

/** 同步当前 Agent、会话到 URL：只改地址栏，不触发路由跳转，避免页面重新渲染 */
function syncUrl() {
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

/** 切换会话、接收结束、加载完成、打开或关闭子会话抽屉时：回读期间收到的更新，按需跟随会话；开始接收时断开跟随 */
watch([activeSessionId, streaming, messageLoading, sessionUpdate.viewers], () => {
  if (refreshPending) {
    refreshSessionMessages()
  }
  syncFollow()
})

/** 初始化 */
onMounted(async () => {
  getSimpleModelList(AiModelTypeEnum.CHAT).then((list) => (chatModelList.value = list))
  await Promise.all([getAgentList(), getSessionList()])
  const sessionId = parseId(route.query.id)
  if (sessionId) {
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

/** 再次激活：首页明确打开时，重新定位到目标；否则恢复失活时断开的接收 */
onActivated(() => {
  pageActive = true
  const open = pendingOpen
  pendingOpen = false
  // 首次挂载由 onMounted 按 query 初始化，不重复处理
  if (!initialized) {
    return
  }
  if (open) {
    handleOpen()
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
    return
  }
  syncFollow()
})

/** 切换标签页：只断开接收，不终止生成 */
onDeactivated(() => {
  pageActive = false
  stopFollow()
  stopStream()
})

/** 卸载 */
onBeforeUnmount(() => {
  pageActive = false
  stopFollow()
  stopStream()
  removeOpenGuard()
  cachedViewKeys.delete(viewKey)
})
</script>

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
      <DocAlert title="Agent 对话" url="https://doc.iocoder.cn/ai/session/" />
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
        <!-- 工作空间：Agent 开启了代码沙箱、或会话已有沙箱实例时提供 -->
        <el-tooltip
          v-if="workspaceEnabled"
          :content="workspaceVisible ? '收起工作空间' : '工作空间'"
          placement="bottom"
        >
          <el-button
            text
            class="flex-shrink-0 !px-8px"
            :type="workspaceVisible ? 'primary' : undefined"
            :aria-pressed="workspaceVisible"
            @click="toggleWorkspace"
          >
            <Icon icon="ep:folder-opened" :size="16" class="mr-4px" /> 工作空间
          </el-button>
        </el-tooltip>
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
          :answering-message-id="answering ? answeringMessageId : undefined"
          tool-confirmable
          :confirming-tool="confirmingTool"
          @toggle-source="handleSourceToggle"
          @regenerate="handleRegenerate"
          @edit-resend="handleEditResend"
          @answer="handleAnswer"
          @confirm-tool="handleToolConfirm"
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
            :web-search="webSearch"
            :reasoning-level="reasoningLevel"
            :disabled="!activeAgent"
            :streaming="streaming"
            :stop-requested="stopRequested"
            :compacting="compacting"
            :web-search-enabled="!activeAgentRemote && activeAgent?.webSearchEnabled"
            :reasoning-levels="activeAgentRemote ? [] : reasoningLevels"
            :remote="activeAgentRemote"
            :model-id="currentModelId"
            @update:model-id="handleModelChange"
            @update:web-search="(value: boolean) => handleSettingChange({ webSearch: value })"
            @update:reasoning-level="
              (value?: string) => handleSettingChange({ reasoningLevel: value })
            "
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

    <!-- 工作空间：会话在沙箱里的工作目录，与来源栏不同时展示 -->
    <SessionWorkspace
      v-if="workspaceVisible && workspaceEnabled"
      ref="workspaceRef"
      :session-id="activeSessionId"
      @close="workspaceVisible = false"
    />

    <!-- 我的记忆 -->
    <SessionMemoryDrawer ref="memoryRef" :agent-id="activeAgentId" />
  </el-container>
</template>
