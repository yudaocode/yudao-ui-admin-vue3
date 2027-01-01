import type { InjectionKey } from 'vue'

import type { SurveyDraftRespVO } from '@/api/survey/survey'

import type { Designer, DesignerDocument } from './use-designer'

import { useEventListener } from '@vueuse/core'
import { ElMessageBox } from 'element-plus'

import { getSurvey, getSurveyDraft, saveSurveyDraft } from '@/api/survey/survey'
import { SilentRequestError } from '@/config/axios/service'
import { useUserStore } from '@/store/modules/user'
import { parseSchema } from '@/views/survey/components/schema'
import { isDraftConflict } from '@/views/survey/utils'

import {
  getLocalDraftKey,
  isEditRevoked,
  isSameContent,
  parseLocalDraft,
  stringifyLocalDraft
} from '../utils'

const AUTO_SAVE_DELAY = 2000 // 停止修改后自动保存的间隔，毫秒
const BACKUP_DELAY = 500 // 停止修改后写入本地备份的间隔，毫秒
const TITLE_MAX_LENGTH = 200

export const DRAFT_REVOKED_KEY: InjectionKey<() => Promise<void>> = Symbol('survey-draft-revoked') // 编辑权限被取消后的处理，由使用设计器的页面提供

/** 保存状态 */
export type DraftStatus = 'conflict' | 'dirty' | 'failed' | 'invalid' | 'saved' | 'saving'

/** 本地备份的恢复提示 */
export interface DraftRecovery {
  document: DesignerDocument // 本地未保存的内容
  time: number // 备份时间
}

/**
 * 草稿的加载、自动保存、冲突处理与本地恢复
 *
 * @param surveyId 问卷编号
 * @param designer 设计器状态
 * @param onSaved 保存成功后的回调，参数为已保存的标题
 * @param onReloaded 冲突后载入最新草稿的回调
 */
export function useDraft(
  surveyId: number,
  designer: Designer,
  onSaved: (title: string) => void,
  onReloaded: () => void
) {
  const message = useMessage()
  const storageKey = getLocalDraftKey(useUserStore().getUser.id, surveyId)
  const onRevoked = inject(DRAFT_REVOKED_KEY, undefined)

  const loading = ref(true)
  const loadFailed = ref(false)
  const saving = ref(false)
  const failed = ref(false)
  const savedTime = ref<Date | number>() // 最近保存时间
  const recovery = shallowRef<DraftRecovery>()
  const revoked = ref(false) // 编辑权限已被取消，不再保存
  const draftRevision = ref<number>() // 编辑内容所基于的草稿修订号
  const conflicted = ref(false) // 草稿已被其他协作者或窗口修改，载入最新草稿前不再保存
  let disposed = false // 设计器已卸载或已放弃修改，不再保存与备份
  let savingTask: Promise<void> | undefined
  let conflictTask: Promise<void> | undefined
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let backupTimer: ReturnType<typeof setTimeout> | undefined

  const titleError = computed(() => {
    const title = designer.document.value.title
    if (!title.trim()) {
      return '问卷标题不能为空'
    }
    return title.length > TITLE_MAX_LENGTH ? `问卷标题不能超过 ${TITLE_MAX_LENGTH} 个字符` : ''
  })
  const status = computed<DraftStatus>(() => {
    if (saving.value) {
      return 'saving'
    }
    if (conflicted.value) {
      return 'conflict'
    }
    if (!designer.dirty.value) {
      return 'saved'
    }
    if (titleError.value) {
      return 'invalid'
    }
    return failed.value ? 'failed' : 'dirty'
  })

  /** 草稿转为编辑内容 */
  function toDocument(data: SurveyDraftRespVO): DesignerDocument {
    return {
      title: data.title,
      description: data.description ?? '',
      schema: parseSchema(data.content)
    }
  }

  /** 以服务端草稿为准，清空撤销记录 */
  function applyDraft(data: SurveyDraftRespVO) {
    savedTime.value = data.updateTime
    draftRevision.value = data.draftRevision ?? undefined
    failed.value = false
    conflicted.value = false
    designer.load(toDocument(data))
  }

  /** 加载草稿；本地有未保存的内容时提示恢复 */
  async function load() {
    loading.value = true
    loadFailed.value = false
    try {
      const data = await getSurveyDraft(surveyId)
      if (disposed) {
        return
      }
      applyDraft(data)
      const backup = parseLocalDraft(readStorage())
      if (!backup) {
        return
      }
      if (isSameContent(backup.document, designer.document.value)) {
        removeBackup()
        return
      }
      recovery.value = {
        document: { ...backup.document, schema: parseSchema(backup.document.schema) },
        time: backup.time
      }
    } catch {
      loadFailed.value = true
    } finally {
      loading.value = false
    }
  }

  // ========== 保存 ==========

  /** 发送一次保存请求；不用响应覆盖编辑区，避免冲掉请求期间的新输入 */
  async function sendSave(): Promise<void> {
    const sent = designer.document.value
    const revision = await saveSurveyDraft({
      id: surveyId,
      title: sent.title,
      description: sent.description,
      content: sent.schema,
      draftRevision: draftRevision.value
    })
    draftRevision.value = revision ?? undefined
    designer.savedDocument.value = sent // 卸载后也要更新，据此判断本地备份能否删除
    if (disposed) {
      return
    }
    savedTime.value = Date.now()
    onSaved(sent.title)
  }

  /** 保存失败后确认编辑权限；已被取消时保留本地备份，由页面切换为只读 */
  async function checkRevoked(error: unknown) {
    if (!(await isEditRevoked(error, () => getSurvey(surveyId))) || disposed) {
      return
    }
    revoked.value = true
    clearTimeout(saveTimer)
    message.warning(
      writeBackup()
        ? '你的编辑权限已被取消，未保存的修改已备份在这台电脑上'
        : '你的编辑权限已被取消'
    )
    await onRevoked?.()
  }

  /** 提交当前内容 */
  async function submit(): Promise<void> {
    saving.value = true
    failed.value = false
    // 权限确认包含在任务内，等待中的保存在确认完成后才继续
    savingTask = sendSave().catch(async (error) => {
      if (isDraftConflict(error)) {
        conflicted.value = true
        throw error
      }
      if (error instanceof SilentRequestError) {
        message.notifyError(error.message)
      }
      await checkRevoked(error)
      throw error
    })
    try {
      await savingTask
    } catch (error) {
      failed.value = !conflicted.value
      throw error
    } finally {
      savingTask = undefined
      saving.value = false
      if (!designer.dirty.value) {
        removeBackup()
      } else if (!failed.value) {
        scheduleSave()
      }
    }
  }

  /** 保存草稿；标题不合法时提示，内容保持未保存状态 */
  async function save(): Promise<void> {
    clearTimeout(saveTimer)
    designer.history.commit()
    // 自动保存与手动保存可能同时等待，逐个执行，避免较早的内容覆盖较新的内容
    while (savingTask) {
      await savingTask.catch(() => undefined)
    }
    if (!designer.dirty.value || disposed) {
      return
    }
    if (revoked.value) {
      throw new Error('你的编辑权限已被取消')
    }
    if (conflicted.value) {
      await handleConflict()
      throw new Error('问卷草稿已被修改')
    }
    if (titleError.value) {
      message.warning(titleError.value)
      return
    }
    try {
      await submit()
    } catch (error) {
      if (conflicted.value) {
        await handleConflict()
      }
      // 载入最新草稿后仍按未保存处理，避免调用方继续发布没有看过的内容
      throw error
    }
  }

  /** 延迟自动保存；失败后等到下次修改或手动保存再试，避免反复弹出错误；冲突期间暂停 */
  function scheduleSave() {
    clearTimeout(saveTimer)
    if (disposed || conflicted.value) {
      return
    }
    saveTimer = setTimeout(async () => {
      if (!designer.dirty.value || revoked.value || recovery.value || titleError.value) {
        return
      }
      try {
        await save()
      } catch {
        // 失败状态已显示在工具栏，本地备份仍然保留；冲突后可能已载入最新草稿，此时没有未保存的修改
        failed.value = designer.dirty.value && !conflicted.value
      }
    }, AUTO_SAVE_DELAY)
  }

  // ========== 冲突 ==========

  /** 放弃未保存的修改，载入最新草稿并恢复自动保存；加载失败时保留当前内容与冲突状态 */
  async function reload() {
    loading.value = true
    try {
      const data = await getSurveyDraft(surveyId)
      if (disposed) {
        return
      }
      applyDraft(data)
      // 等待用户选择是否恢复时保留备份
      if (!recovery.value) {
        removeBackup()
      }
      onReloaded()
    } catch {
      // 请求层已提示失败原因
    } finally {
      loading.value = false
    }
  }

  /** 询问冲突的处理方式 */
  async function confirmConflict() {
    try {
      await ElMessageBox.confirm(
        '问卷草稿已被其他协作者或窗口修改，已暂停自动保存以免覆盖对方内容。加载最新版本会放弃当前未保存的修改；如需保留，请留在当前页，复制后再加载。',
        '草稿冲突',
        {
          confirmButtonText: '加载最新版本',
          cancelButtonText: '留在当前页',
          type: 'warning',
          closeOnClickModal: false
        }
      )
    } catch {
      return
    }
    await reload()
  }

  /** 进入冲突状态并提示处理；已在提示时不重复弹出 */
  async function handleConflict(): Promise<void> {
    if (disposed) {
      return
    }
    conflicted.value = true
    clearTimeout(saveTimer)
    conflictTask ??= confirmConflict().finally(() => {
      conflictTask = undefined
    })
    await conflictTask
  }

  // ========== 本地备份 ==========

  /** 读取本地备份；浏览器禁用存储时视为没有 */
  function readStorage(): string | null {
    try {
      return localStorage.getItem(storageKey)
    } catch {
      return null
    }
  }

  /**
   * 写入本地备份
   *
   * @returns 是否已写入
   */
  function writeBackup(): boolean {
    clearTimeout(backupTimer)
    if (!designer.dirty.value || recovery.value || disposed) {
      return false
    }
    try {
      const text = stringifyLocalDraft(designer.document.value, Date.now())
      localStorage.setItem(storageKey, text)
      return true
    } catch {
      // 存储空间不足时放弃备份，不影响编辑与自动保存
      return false
    }
  }

  /** 删除本地备份 */
  function removeBackup() {
    clearTimeout(backupTimer)
    try {
      localStorage.removeItem(storageKey)
    } catch {
      // 浏览器禁用存储时没有可删除的备份
    }
  }

  /** 恢复本地内容；作为一步修改，可以撤销回服务端的草稿 */
  function restoreBackup() {
    const value = recovery.value?.document
    recovery.value = undefined
    if (value) {
      designer.apply(value)
    }
  }

  /** 放弃本地内容 */
  function discardBackup() {
    recovery.value = undefined
    removeBackup()
  }

  /** 放弃未保存的修改：删除本地备份，之后不再保存与备份 */
  function discard() {
    disposed = true
    clearTimeout(saveTimer)
    removeBackup()
  }

  watch(designer.document, () => {
    if (disposed) {
      return
    }
    if (!designer.dirty.value) {
      // 撤销回已保存的内容后，旧备份不再有意义；等待用户选择是否恢复时保留
      if (!recovery.value) {
        removeBackup()
      }
      return
    }
    failed.value = false
    scheduleSave()
    clearTimeout(backupTimer)
    backupTimer = setTimeout(writeBackup, BACKUP_DELAY)
  })

  useEventListener(window, 'pagehide', writeBackup)

  onScopeDispose(() => {
    writeBackup()
    disposed = true
    clearTimeout(saveTimer)
    clearTimeout(backupTimer)
  })

  return {
    loading,
    loadFailed,
    status,
    savedTime,
    titleError,
    recovery,
    draftRevision,
    conflicted,
    load,
    save,
    reload,
    handleConflict,
    restoreBackup,
    discardBackup,
    discard
  }
}

export type Draft = ReturnType<typeof useDraft>
