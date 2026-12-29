import type {
  ExamPortalAnswerItemReqVO,
  ExamPortalAnswerEnterQuestionRespVO
} from '@/api/exam/portal/answer'

/** 单题作答 */
export interface AnswerDraft {
  id: number // 答卷试题编号
  userAnswer: string[] // 作答
  flagged: boolean // 是否标记疑难
}

const RETRY_MS = 5 * 1000 // 保存失败后的重试间隔

/**
 * 考场作答队列：修改后记入待存集合并写入本机暂存，延迟保存到服务器；失败后定时重试
 *
 * @param storageKey 本机暂存的键；断网时保留还未保存的作答，交卷后清除
 * @param save 保存作答；返回 false 表示会话已失效
 */
export const useAnswerQueue = (
  storageKey: string,
  save: (items: ExamPortalAnswerItemReqVO[]) => Promise<boolean>
) => {
  const answers = ref<Record<number, AnswerDraft>>({}) // 试题编号与作答的映射
  const pendingIds = ref(new Set<number>()) // 还未保存到服务器的试题编号
  const saving = ref(false) // 是否保存中
  const failed = ref(false) // 最近一次保存是否失败
  const dirtyCount = computed(() => pendingIds.value.size)
  let paused = true // 是否暂停定时保存：未进入考场、交卷中、会话失效
  let timer: number | undefined
  let sending: Promise<boolean> | undefined // 进行中的保存

  /** 查询还未保存的作答 */
  function getPendingItems(): AnswerDraft[] {
    return [...pendingIds.value].map((id) => ({ ...answers.value[id] }))
  }

  /** 写入本机暂存；本机存储不可用时，只保存到服务器 */
  function writeStorage() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(getPendingItems()))
    } catch {
      // 本机存储不可用时，只保存到服务器
    }
  }

  /** 使用服务器的作答初始化，并合并还未保存的作答；重新进入考场时，内存中的作答更新 */
  function init(questions: ExamPortalAnswerEnterQuestionRespVO[]) {
    let localItems = getPendingItems()
    if (localItems.length === 0) {
      try {
        localItems = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      } catch {
        localItems = []
      }
    }
    answers.value = Object.fromEntries(
      questions.map((q) => [q.id, { id: q.id, userAnswer: q.userAnswer ?? [], flagged: q.flagged }])
    )
    localItems = localItems.filter((item) => answers.value[item.id])
    localItems.forEach((item) => (answers.value[item.id] = item))
    pendingIds.value = new Set(localItems.map((item) => item.id))
    failed.value = false
  }

  /** 安排下一次保存 */
  function schedule(delay: number) {
    window.clearTimeout(timer)
    if (!paused && pendingIds.value.size > 0) {
      timer = window.setTimeout(flush, delay)
    }
  }

  /** 修改作答或标记：立即写入本机，延迟后保存 */
  function change(id: number, value: Partial<AnswerDraft>, delay = 0) {
    if (!answers.value[id]) {
      return
    }
    Object.assign(answers.value[id], value)
    pendingIds.value.add(id)
    writeStorage()
    schedule(failed.value ? RETRY_MS : delay)
  }

  /** 立即保存全部待存的作答，返回是否成功；同一时间只有一个请求 */
  async function flush(): Promise<boolean> {
    window.clearTimeout(timer)
    if (sending) {
      return await sending
    }
    const items = getPendingItems()
    if (items.length === 0) {
      return true
    }
    sending = send(items)
    const success = await sending
    sending = undefined
    writeStorage()
    schedule(success ? 0 : RETRY_MS)
    return success
  }

  /** 发送作答；发送期间又修改的，等待下一次保存 */
  async function send(items: AnswerDraft[]) {
    saving.value = true
    try {
      if (!(await save(items))) {
        return false
      }
      items
        .filter((item) => JSON.stringify(answers.value[item.id]) === JSON.stringify(item))
        .forEach((item) => pendingIds.value.delete(item.id))
      failed.value = false
      return true
    } catch {
      failed.value = true
      return false
    } finally {
      saving.value = false
    }
  }

  /** 交卷前保存全部作答：暂停定时保存，返回是否全部保存成功 */
  async function flushAll() {
    pause()
    await sending
    return await flush()
  }

  /** 暂停定时保存 */
  function pause() {
    paused = true
    window.clearTimeout(timer)
  }

  /** 恢复定时保存 */
  function resume() {
    paused = false
    schedule(0)
  }

  /** 交卷后，清除本机暂存 */
  function clear() {
    pendingIds.value = new Set()
    try {
      localStorage.removeItem(storageKey)
    } catch {
      // 本机存储不可用时，没有暂存需要清除
    }
  }

  return {
    answers,
    dirtyCount,
    saving,
    failed,
    init,
    change,
    flush,
    flushAll,
    pause,
    resume,
    clear
  }
}
