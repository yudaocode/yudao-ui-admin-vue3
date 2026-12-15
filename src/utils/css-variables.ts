/**
 * 设置 CSS 变量，默认写在 html 元素的内联样式上
 */
export function setCssVar(prop: string, val: any, dom = document.documentElement): void {
  dom.style.setProperty(prop, val)
}
