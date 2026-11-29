/**
 * Luckysheet 剪贴板的换行标准化（上游 ICC9BM、ICCAAJ），只在 iframe 自己的 window 上加捕获阶段的 copy、paste 监听，
 * 不改资源包，复制粘贴仍由 Luckysheet 自己完成：
 * 1. 复制：Luckysheet 把选区拼成表格放进 #luckysheet-copy-content 再 execCommand('Copy')。它把富文本单元格的 <font>、<br>
 *    转义成了文字（外部粘贴出现标签文本），与普通单元格里字面的 <s>、<br> 等文字在表格里无法区分；普通单元格里的换行在浏览器
 *    序列化时变成空格。这里改写剪贴板：按 luckysheet.getRange() 的选区把表格单元格对到源单元格，源单元格是富文本（ct.t 为
 *    inlineStr）时按它的 ct.s 生成 <font>、<s>、<br> 元素，其余单元格的文字原样保留（字面标签仍是文字）；换行写成 Excel 的
 *    单元格内换行 <br style="mso-data-placement:same-cell;">；text/plain 按 Excel 的制表符格式，带换行、制表符的单元格加引号。
 *    多个选区、或表格与选区对不上时不改写，同原来
 * 2. 粘贴：表格单元格里的 <br> 元素换成换行符再交给 Luckysheet。外部 Excel 的单元格内换行由此保留（否则 td.text() 丢掉 <br>）；
 *    内部复制的富文本由此通过 Luckysheet 的内部粘贴校验，按原单元格（含各段样式）粘贴。单元格里的文字不当 HTML 解析：
 *    未改写的旧剪贴板里转义成文字的富文本同原来（Luckysheet 内部粘贴校验报错，在 rangePasteBefore 钩子之前，宿主拦不到）
 * 不处理：单元格编辑框里的复制粘贴（同原来按纯文本）；外部粘贴的多行文字是普通文本，设计器里仍按一行显示，值保留换行，
 * 预览、导出按换行分行
 */

/** Excel 的单元格内换行 */
const EXCEL_BR = '<br style="mso-data-placement:same-cell;">'

/** 已安装的 window，避免重复监听 */
const installed = new WeakSet<Window>()

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** <font> 元素：只带 style */
const fontHtml = (style: string | null, inner: string) =>
  style
    ? `<font style="${escapeHtml(style).replace(/"/g, '&quot;')}">${inner}</font>`
    : `<font>${inner}</font>`

/** Luckysheet 富文本单元格（ct.t 为 inlineStr）的一段 */
interface InlineSegment {
  v?: string
  fs?: number
  bl?: number
  it?: number
  un?: number
  cl?: number
  fc?: string
}

/** Luckysheet 复制时按 v 取值的格式（其余按 m） */
const W_FORMAT = /^(w|W)((0?)|(0\.0+))$/

/**
 * 源单元格的富文本段：同 Luckysheet 复制，只有 ct.t 为 inlineStr 且没有可显示的 m、v 时才按各段拼富文本，否则复制的是普通文字
 *
 * @return 富文本段；不是富文本时返回 null
 */
const inlineSegments = (cell: any): InlineSegment[] | null => {
  const ct = cell?.ct
  if (ct?.t !== 'inlineStr' || !Array.isArray(ct.s)) return null
  const shown = W_FORMAT.test(ct.fa ?? '') ? cell.v : (cell.m ?? cell.v)
  return shown == null ? ct.s : null
}

/**
 * 按源单元格的富文本段生成 HTML：同 Luckysheet 每行一个 <font>，删除线用 <s>，行之间用 br。没有样式、空行也写 <font>：
 * Luckysheet 内部粘贴校验用 $(html) 取文字，不以 < 开头会被当选择器，首尾的换行会被丢掉
 */
const inlineHtml = (segments: InlineSegment[], br: string) =>
  segments
    .map((segment) => {
      const style = [
        segment.fs && `font-size: ${segment.fs}pt`,
        segment.bl && 'font-weight: bold',
        segment.it && 'font-style: italic',
        segment.un && 'text-decoration: underline',
        segment.fc && `color: ${segment.fc}`
      ]
        .filter(Boolean)
        .join('; ')
      return String(segment.v ?? '')
        .split(/\r\n|\r|\n/)
        .map((line) => {
          const inner = segment.cl ? `<s>${escapeHtml(line)}</s>` : escapeHtml(line)
          return fontHtml(style, inner)
        })
        .join(br)
    })
    .join('')

/**
 * 复制表格各单元格对应源单元格的富文本段：同 Luckysheet 拼表，按 getRange() 的选区逐行逐列，跳过隐藏的行列、被合并覆盖的单元格
 *
 * @return 按表格行、单元格排列的富文本段（不是富文本为 null）；多个选区、或与表格的行数、单元格数对不上时返回 null
 */
const copySourceInline = (luckysheet: any, table: Element) => {
  const ranges = luckysheet?.getRange?.()
  const sheet = luckysheet?.getSheet?.()
  if (!Array.isArray(ranges) || ranges.length !== 1 || !sheet?.data) return null
  const { row, column } = ranges[0]
  const { rowhidden, colhidden } = sheet.config || {}
  const result: (InlineSegment[] | null)[][] = []
  for (let r = row[0]; r <= row[1]; r++) {
    if (rowhidden?.[r] != null) continue
    const cells: (InlineSegment[] | null)[] = []
    for (let c = column[0]; c <= column[1]; c++) {
      const cell = sheet.data[r]?.[c]
      if (colhidden?.[c] != null || (cell?.mc && !('rs' in cell.mc))) continue
      cells.push(inlineSegments(cell))
    }
    result.push(cells)
  }
  const rows = table.querySelectorAll('tr')
  const matched =
    rows.length === result.length &&
    result.every((cells, i) => rows[i].querySelectorAll('td, th').length === cells.length)
  return matched ? result : null
}

/**
 * 把节点转成只含文字、<font style>、<s>、<br> 的 HTML；文字里的换行写成 br
 */
const toSafeHtml = (node: Node, br: string): string => {
  if (node.nodeType === 3) {
    return escapeHtml(node.textContent || '').replace(/\r\n|\r|\n/g, br)
  }
  if (node.nodeType !== 1) return ''
  const element = node as Element
  const tag = element.tagName.toLowerCase()
  if (tag === 'br') return br
  const inner = Array.from(element.childNodes)
    .map((child) => toSafeHtml(child, br))
    .join('')
  if (tag === 'font') return fontHtml(element.getAttribute('style'), inner)
  return tag === 's' ? `<s>${inner}</s>` : inner
}

/** 单元格的纯文字：br 记为换行 */
const cellText = (nodes: Node[]): string =>
  nodes
    .map((node) =>
      node.nodeType === 1 && (node as Element).tagName.toLowerCase() === 'br'
        ? '\n'
        : node.nodeType === 1
          ? cellText(Array.from(node.childNodes))
          : node.textContent || ''
    )
    .join('')

/** Excel 制表符格式的单元格：同 Excel 只在带换行、制表符时加引号（引号写两遍），其余原样 */
const quoteTsv = (text: string) => {
  const value = text.replace(/\r\n|\r/g, '\n')
  return /[\n\t]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/**
 * 复制：改写 Luckysheet 的复制表格（不改它的 DOM，改副本），见文件注释
 *
 * @param inline 各单元格对应源单元格的富文本段，见 copySourceInline
 * @return 写入剪贴板的 text/html、text/plain
 */
export const normalizeCopyTable = (table: Element, inline: (InlineSegment[] | null)[][]) => {
  const copy = table.cloneNode(true) as Element
  const lines: string[] = []
  copy.querySelectorAll('tr').forEach((row, i) => {
    const cells: string[] = []
    row.querySelectorAll('td, th').forEach((cell, j) => {
      const segments = inline[i][j]
      if (segments) {
        cells.push(quoteTsv(segments.map((segment) => segment.v ?? '').join('')))
        cell.innerHTML = inlineHtml(segments, EXCEL_BR)
        return
      }
      const nodes = Array.from(cell.childNodes)
      cells.push(quoteTsv(cellText(nodes)))
      cell.innerHTML = nodes.map((node) => toSafeHtml(node, EXCEL_BR)).join('')
    })
    lines.push(cells.join('\t'))
  })
  return { html: copy.outerHTML, text: lines.join('\n') }
}

/**
 * 粘贴：表格单元格里的 br 元素换成换行符，单元格里的文字不解析，见文件注释
 *
 * @return 改写后的 HTML；没有需要改的单元格时返回原文
 */
export const normalizePasteHtml = (html: string, parser: DOMParser) => {
  if (!/<br/i.test(html)) return html
  const doc = parser.parseFromString(html, 'text/html')
  let changed = false
  doc.querySelectorAll('td, th').forEach((cell) => {
    if (!cell.querySelector('br')) return
    cell.innerHTML = Array.from(cell.childNodes)
      .map((node) => toSafeHtml(node, '\n'))
      .join('')
    changed = true
  })
  return changed ? doc.documentElement.outerHTML : html
}

/** 在 iframe 的 window 上安装复制、粘贴的换行标准化，同一 window 只装一次 */
export const installLuckysheetClipboard = (
  win: Window & typeof globalThis & { luckysheet?: any }
) => {
  if (installed.has(win)) return
  installed.add(win)
  const parser = new win.DOMParser()
  const doc = win.document
  // 1. 复制：只处理 Luckysheet 复制选区时的 execCommand('Copy')，其他复制（编辑框、图片等）不动；
  //    此时 Luckysheet 还在复制的调用里，getRange() 就是复制的选区
  win.addEventListener(
    'copy',
    (event) => {
      const box = doc.getElementById('luckysheet-copy-content')
      const target = event.target as Node | null
      const table = box?.querySelector('table[data-type="luckysheet_copy_action_table"]')
      if (!table || !event.clipboardData || !target || !box!.contains(target)) return
      const inline = copySourceInline(win.luckysheet, table)
      if (!inline) return
      const { html, text } = normalizeCopyTable(table, inline)
      event.clipboardData.setData('text/html', html)
      event.clipboardData.setData('text/plain', text)
      event.preventDefault()
    },
    true
  )
  // 2. 粘贴：HTML 需要改写时，拦下原事件，带着改写后的剪贴板重新派发给 Luckysheet（它的单元格编辑框分支只取 text/plain，不受影响）；
  //    输入框、其他可编辑区域（公式栏、复制用的 #luckysheet-copy-content 等）靠浏览器默认粘贴，不拦
  const dispatched = new WeakSet<Event>()
  win.addEventListener(
    'paste',
    (event) => {
      const data = event.clipboardData
      const target = event.target as Element | null
      if (dispatched.has(event) || !data || !target?.closest) return
      if (target.closest('input, textarea, [contenteditable]:not(#luckysheet-rich-text-editor)'))
        return
      const html = data.getData('text/html')
      const fixed = html ? normalizePasteHtml(html, parser) : html
      if (!html || fixed === html) return
      const transfer = new win.DataTransfer()
      data.types
        .filter((type) => type !== 'Files')
        .forEach((type) => transfer.setData(type, data.getData(type)))
      transfer.setData('text/html', fixed)
      const replay = new win.ClipboardEvent('paste', {
        clipboardData: transfer,
        bubbles: true,
        cancelable: true
      })
      dispatched.add(replay)
      event.stopImmediatePropagation()
      event.preventDefault()
      target.dispatchEvent(replay)
    },
    true
  )
}
