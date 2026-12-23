/**
 * 表格组件 widgetTable 的列「显示方式」：纯文本（缺省）、HTML 或图片（图片列见 table-image-cell.vue）。
 *
 * HTML 列只保留加粗、斜体和换行（strong、b、em、i、br），不保留任何属性（含 aria-*、data-*）；
 * 用 vue-dompurify-html 单独建的指令和净化配置，不影响宿主全局的 v-dompurify-html。
 * 设计器、后台预览、匿名分享都由 widgetTable 渲染，导出 XLSX、CSV 也复用同一个指令取可见文字。
 */
import type { DirectiveBinding, VNode } from 'vue'
import { buildVueDompurifyHTMLDirective } from 'vue-dompurify-html'

/** 列的显示方式，存在列配置 dynamicAddTable[].displayType；缺字段按纯文本 */
export const AJ_TABLE_COLUMN_DISPLAY_TYPE = {
  TEXT: 'text', // 纯文本
  HTML: 'html', // HTML
  IMAGE: 'image' // 图片
} as const

export const AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS = [
  { label: '纯文本', value: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT },
  { label: 'HTML', value: AJ_TABLE_COLUMN_DISPLAY_TYPE.HTML },
  { label: '图片', value: AJ_TABLE_COLUMN_DISPLAY_TYPE.IMAGE }
] // 编辑列弹窗的「显示方式」选项

/** 是否按 HTML 显示：只认显式配置的 html，缺字段或其他值都按纯文本 */
export const isHtmlColumn = (column?: { displayType?: string } | null) =>
  column?.displayType === AJ_TABLE_COLUMN_DISPLAY_TYPE.HTML

/** 是否按图片显示：值是图片地址，导出时仍为原值 */
export const isImageColumn = (column?: { displayType?: string } | null) =>
  column?.displayType === AJ_TABLE_COLUMN_DISPLAY_TYPE.IMAGE

/**
 * HTML 列的净化配置：只留 strong、b、em、i、br，去掉全部属性。
 * DOMPurify 默认放行 aria-* 属性（ALLOWED_ATTR 为空也放行），这里显式关闭；
 * ALLOW_ARIA_ATTR 不在 vue-dompurify-html 的配置类型里，所以先定义成常量再传入
 */
const TABLE_HTML_PURIFY_CONFIG = {
  ALLOWED_TAGS: ['strong', 'b', 'em', 'i', 'br'],
  ALLOWED_ATTR: [],
  ALLOW_ARIA_ATTR: false,
  ALLOW_DATA_ATTR: false
}

/** HTML 列的渲染指令（模板里写 v-table-html）：按上面的配置净化后写入 innerHTML */
export const vTableHtml = buildVueDompurifyHTMLDirective({ default: TABLE_HTML_PURIFY_CONFIG })

/** 收集净化后节点的可见文字：br 换行，连续空白同浏览器一样合并成一个空格 */
const collectText = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.nodeValue || '').replace(/[ \t\n\r\f]+/g, ' ')
  }
  if (node.nodeName === 'BR') {
    return '\n'
  }
  return Array.from(node.childNodes).map(collectText).join('')
}

/**
 * HTML 列导出的值：字符串按渲染时同一个指令净化，取可见文字，br 转成换行；
 * null、undefined、数字、布尔等不是字符串的值原样返回，导出表现与纯文本列相同
 */
export const toTableHtmlText = (value: unknown) => {
  if (typeof value !== 'string') {
    return value
  }
  const el = document.createElement('div')
  // 与渲染同一个指令、同一份净化配置；写入游离节点，不进页面
  vTableHtml.mounted!(
    el,
    { value } as DirectiveBinding<string>,
    null as unknown as VNode<any, HTMLElement>,
    null
  )
  // 相邻行内节点交界处的空格（如「甲 」和「<b> 乙</b>」）再合并一次；只合并普通空格，br 换行和 NBSP 保留
  return collectText(el)
    .replace(/ {2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/^ +| +$/g, '')
}

/**
 * 表格软件会把以 = + - @（含全角 ＝ ＋ － ＠）开头的单元格当作公式，前面有空白、换行时同样识别；
 * 制表符、回车开头也按公式起始处理
 */
const CSV_FORMULA_START = /^(?:[\t\r]|\s*[=+\-@＝＋－＠])/

/**
 * HTML 列导出 CSV 时防公式误识别：标签去掉后的文字可能以公式起始字符开头，
 * 这时在整段文字前加单引号，按文本处理（原有的首尾换行保留）；正常文字原样返回。只用于 HTML 列转换后的字符串
 */
export const escapeCsvFormula = <T>(value: T): T | string =>
  typeof value === 'string' && CSV_FORMULA_START.test(value) ? `'${value}` : value
