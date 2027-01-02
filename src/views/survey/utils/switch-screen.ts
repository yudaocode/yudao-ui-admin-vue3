const EXEMPT_TIMEOUT = 60 * 1000 // 豁免的最长等待时间，单位毫秒；超时后离开页面照常计入切屏

let exemptDeadline = 0 // 豁免的截止时间，0 表示没有豁免

/** 清除豁免 */
function clearExemption() {
  exemptDeadline = 0
  window.removeEventListener('focus', clearExemption)
}

/** 下一次离开页面不计入切屏，用于打开系统相机或相册；没有离开就回到页面时自动失效 */
export function exemptNextSwitchScreen() {
  exemptDeadline = Date.now() + EXEMPT_TIMEOUT
  window.addEventListener('focus', clearExemption)
}

/** 使用豁免，返回本次离开页面是否不计入切屏；每次豁免只能使用一次 */
export function consumeSwitchScreenExemption(): boolean {
  const exempted = Date.now() < exemptDeadline
  clearExemption()
  return exempted
}

/** 打开文件选择框；移动端会切换到相机或相册，这次离开不计入切屏 */
export function openFilePicker(input?: HTMLInputElement) {
  if (!input) {
    return
  }
  exemptNextSwitchScreen()
  input.addEventListener('change', clearExemption, { once: true })
  input.addEventListener('cancel', clearExemption, { once: true })
  input.click()
}
