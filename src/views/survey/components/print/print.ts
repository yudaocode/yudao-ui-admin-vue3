const RESOURCE_TIMEOUT = 15000 // 样式与图片的最长等待时间，避免单个失效资源阻塞打印
const FRAME_TIMEOUT = 10 * 60 * 1000 // 部分浏览器不触发 afterprint，超时后移除打印文档

const PRINT_STYLE = `
@page { size: A4; margin: 14mm 12mm; }
html, body, #app {
  width: auto !important;
  min-width: 0 !important;
  height: auto !important;
  margin: 0 !important;
  overflow: visible !important;
  background: #fff !important;
}
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
` // 页面根节点固定高度并隐藏溢出，会把打印内容截成一屏，在独立文档中解除

let currentFrame: HTMLIFrameElement | undefined

/** 移除打印用的 iframe，默认移除当前的；指定时只移除自己创建的，不影响后来的打印 */
export function removeFrame(frame = currentFrame) {
  frame?.remove()
  if (currentFrame === frame) {
    currentFrame = undefined
  }
}

/** 等待资源加载，失败与超时都继续 */
function waitForLoad(element: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer)
      element.removeEventListener('load', finish)
      element.removeEventListener('error', finish)
      resolve()
    }
    const timer = window.setTimeout(finish, RESOURCE_TIMEOUT)
    element.addEventListener('load', finish)
    element.addEventListener('error', finish)
  })
}

/** 复制当前页面的样式 */
function copyStyles(target: Document): Promise<void>[] {
  const tasks: Promise<void>[] = []
  document.querySelectorAll<HTMLElement>('style, link[rel="stylesheet"]').forEach((source) => {
    const element = target.importNode(source, true)
    if (source instanceof HTMLLinkElement) {
      ;(element as HTMLLinkElement).href = source.href
      tasks.push(waitForLoad(element))
    }
    target.head.appendChild(element)
  })
  const style = target.createElement('style')
  style.textContent = PRINT_STYLE
  target.head.appendChild(style)
  return tasks
}

/** 等待图片就绪；加载失败的图片换成文字，避免打印出空白 */
async function waitForImages(target: Document) {
  const images = Array.from(target.images)
  await Promise.all(
    images.map((image) => (image.complete ? Promise.resolve() : waitForLoad(image)))
  )
  images
    .filter((image) => !image.naturalWidth)
    .forEach((image) => image.replaceWith(target.createTextNode('（图片加载失败）')))
}

/**
 * 在独立文档中打印元素，内容可以跨页；准备期间又发起打印时，只打印最后一次
 *
 * @param element 需要打印的元素；图表需要先转为图片
 * @param title 文档标题，用作另存 PDF 的文件名
 */
export async function printElement(element: HTMLElement, title: string): Promise<void> {
  removeFrame()
  const frame = document.createElement('iframe')
  // 按 A4 宽度移出可视区；不能用 display: none，否则图片与版面不会计算
  frame.style.cssText = 'position:fixed;top:0;left:-10000px;width:794px;height:1123px;border:0;'
  frame.setAttribute('aria-hidden', 'true')
  frame.srcdoc = '<!DOCTYPE html><html lang="zh-CN"><head></head><body></body></html>'
  const frameReady = waitForLoad(frame)
  document.body.appendChild(frame)
  currentFrame = frame
  await frameReady
  if (currentFrame !== frame) {
    return
  }

  try {
    const target = frame.contentDocument
    const targetWindow = frame.contentWindow
    if (!target || !targetWindow) {
      throw new Error('无法创建打印文档')
    }
    target.title = title
    const styleTasks = copyStyles(target)
    target.body.appendChild(target.importNode(element, true))
    await Promise.all([...styleTasks, waitForImages(target)])
    if (currentFrame !== frame) {
      return
    }
    await target.fonts?.ready
    if (currentFrame !== frame) {
      return
    }

    targetWindow.addEventListener('afterprint', () => removeFrame(frame), { once: true })
    targetWindow.focus()
    targetWindow.print()
    window.setTimeout(() => removeFrame(frame), FRAME_TIMEOUT)
  } catch (error) {
    removeFrame(frame)
    throw error
  }
}
