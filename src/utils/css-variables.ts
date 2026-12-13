/**
 * 设置 CSS 变量，默认写在 html 元素的内联样式上
 */
export function setCssVar(prop: string, val: any, dom = document.documentElement): void {
  dom.style.setProperty(prop, val)
}

/**
 * 读取 CSS 变量的计算值，未定义时返回空字符串
 *
 * 与上游不同：结果会去掉首尾空白
 */
export function getCssVar(prop: string, dom = document.documentElement): string {
  return getComputedStyle(dom).getPropertyValue(prop).trim()
}
