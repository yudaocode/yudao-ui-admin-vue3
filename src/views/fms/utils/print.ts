import { escapeHtml as escapeHtmlText } from '@/utils'
import { formatDate } from '@/utils/date'

/** FMS 表格打印参数 */
export interface FmsTablePrintOptions {
  title: string // 打印标题
  companyName: string // 编制单位名称
  periodLabel: string // 会计期间文案
  centerText?: string // 表头居中文案
  footerLabels?: string[] // 页脚标签
  tableElement: HTMLElement // 待打印的表格元素
}

/**
 * 构建 FMS 表格打印文档
 *
 * @param options 打印参数
 * @return 可供 iframe 预览的 HTML
 */
export function buildFmsTablePrintHtml(options: FmsTablePrintOptions) {
  const header = cloneTableSection(options.tableElement, '.el-table__header-wrapper thead')
  const body = cloneTableSection(options.tableElement, '.el-table__body-wrapper tbody')
  const footer = cloneTableSection(options.tableElement, '.el-table__footer-wrapper tfoot')
  if (!header || !body) {
    throw new Error('未找到可打印的表格内容')
  }
  const printDate = formatDate(new Date(), 'YYYY-MM-DD')
  const footerLabels = [...(options.footerLabels || []), `打印日期：${printDate}`]
    .map((label) => `<span>${escapeHtml(label)}</span>`)
    .join('')
  return `<!doctype html>
    <html lang="zh-CN">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(options.title)}</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; background: #eef0f3; color: #303133; font-family: Arial, "Microsoft YaHei", sans-serif; font-size: 14px; }
          .print-page { width: calc(100% - 32px); min-height: 210mm; margin: 16px auto; padding: 12mm; background: #fff; box-shadow: 0 2px 12px rgba(0, 0, 0, .12); }
          h1 { margin: 0; text-align: center; font-size: 28px; font-weight: 600; }
          .print-meta, .print-footer { display: flex; justify-content: space-between; gap: 20px; padding: 12px 0; }
          .print-meta span { flex: 1; }
          .print-meta span:nth-child(2) { text-align: center; }
          .print-meta span:last-child { text-align: right; }
          table { width: 100%; border-collapse: collapse; table-layout: auto; }
          th, td { min-width: 54px; padding: 7px 6px; border: 1px solid #303133; line-height: 1.5; vertical-align: middle; word-break: break-word; }
          th { text-align: center; font-weight: 600; background: #f5f7fa; }
          td.is-right, th.is-right { text-align: right; }
          td.is-center, th.is-center { text-align: center; }
          tr { page-break-inside: avoid; }
          .print-footer { padding-bottom: 0; color: #606266; font-size: 12px; }
          @page { size: A3 landscape; margin: 8mm; }
          @media print {
            body { background: #fff; }
            .print-page { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
          }
        </style>
      </head>
      <body>
        <main class="print-page">
          <h1>${escapeHtml(options.title)}</h1>
          <div class="print-meta">
            <span>编制单位：${escapeHtml(options.companyName)}</span>
            <span>${escapeHtml(options.centerText)}</span>
            <span>${escapeHtml(options.periodLabel)}</span>
          </div>
          <table>${header.outerHTML}${body.outerHTML}${footer?.outerHTML || ''}</table>
          <div class="print-footer">${footerLabels}</div>
        </main>
      </body>
    </html>`
}

/** 克隆表格区域，并移除打印时不需要的控件 */
function cloneTableSection(tableElement: HTMLElement, selector: string) {
  const source = tableElement.querySelector<HTMLElement>(selector)
  if (!source) {
    return undefined
  }
  const clone = source.cloneNode(true) as HTMLElement
  clone.querySelectorAll('button').forEach((button) => {
    button.replaceWith(document.createTextNode(button.textContent || ''))
  })
  clone
    .querySelectorAll('svg, input, textarea, .el-icon, .caret-wrapper, .el-checkbox__input')
    .forEach((element) => element.remove())
  clone.querySelectorAll('[title]').forEach((element) => element.removeAttribute('title'))
  return clone
}

/** 转义 HTML 文本 */
export function escapeHtml(value?: string | number) {
  return escapeHtmlText(String(value ?? ''))
}
