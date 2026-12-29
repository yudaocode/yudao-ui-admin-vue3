const DEBOUNCE_MS = 2000 // 防抖时间：切换标签页会同时触发隐藏与失焦，只记 1 次切屏

/**
 * 切屏检测：切换标签页、最小化、窗口失去焦点都记为切屏；选择附件期间不计
 *
 * @param isEnabled 是否需要检测
 * @param report 上报切屏；失败时抛出异常，等待下一次心跳重试
 */
export const useSwitchMonitor = (isEnabled: () => boolean, report: () => Promise<void>) => {
  let lastLeaveTime = 0 // 最近一次切屏的时间
  let choosingFile = false // 是否正在选择附件；文件选择框会让窗口失去焦点
  let pendingCount = 0 // 等待上报的切屏次数
  let reporting = false // 是否上报中

  /** 上报等待中的切屏；网络异常时保留，等待下一次重试 */
  async function flush() {
    if (reporting) {
      return
    }
    reporting = true
    try {
      while (pendingCount > 0) {
        await report()
        pendingCount--
      }
    } catch {
      // 网络异常时保留，等待心跳恢复后重试
    } finally {
      reporting = false
    }
  }

  /** 离开考场 */
  function handleLeave() {
    if (choosingFile || !isEnabled() || Date.now() - lastLeaveTime < DEBOUNCE_MS) {
      return
    }
    lastLeaveTime = Date.now()
    pendingCount++
    void flush()
  }

  /** 切换标签页、最小化窗口 */
  function handleVisibilityChange() {
    if (document.hidden) {
      handleLeave()
    }
  }

  /** 点击文件上传时，暂停检测；回到页面后恢复 */
  function handleClick(event: MouseEvent) {
    const target = event.target
    choosingFile = target instanceof HTMLInputElement && target.type === 'file'
  }

  /** 窗口获得焦点，说明文件选择框已经关闭 */
  function handleFocus() {
    choosingFile = false
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange)
    document.addEventListener('click', handleClick, true)
    window.addEventListener('blur', handleLeave)
    window.addEventListener('focus', handleFocus)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    document.removeEventListener('click', handleClick, true)
    window.removeEventListener('blur', handleLeave)
    window.removeEventListener('focus', handleFocus)
    pendingCount = 0
  })

  return {
    flush
  }
}
