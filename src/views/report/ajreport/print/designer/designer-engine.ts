import type { HiprintRuntimeSource } from '../runtime/manifest'
import type { PrintContent } from '../runtime/template-safety'

import { HiprintHost } from '../runtime/hiprint-runtime'
import {
  COLUMN_KEYS,
  OPTION_KEYS,
  PANEL_KEYS,
  escapeHtml,
  validatePrintContent,
  wrapPrintContent
} from '../runtime/template-safety'

/**
 * 设计器与 HiPrint 引擎的桥：引擎（画布、拖拽、排版，内部依赖 jQuery）只在宿主 iframe 里运行，
 * Vue 3 + Element Plus 的工具栏、元素面板、属性面板只通过这里读写画布，不直接依赖 jQuery。
 *
 * 安全边界同预览：交给引擎前只保留允许的面板、元素、表格列属性，文字一律转义（设计态引擎同样用 .html() 写入标题、测试数据）；
 * 从引擎读回（getJson）时再反转义，保存的仍是用户输入的原文。宿主 iframe 的 CSP 不放行内联脚本，作为第二道防线。
 *
 * 写画布的两种方式：
 * 1. 普通属性：引擎元素的 updateOption，画布立即刷新，并记入引擎的撤销历史；
 * 2. 位置尺寸、表格列、新增与删除元素、纸张与面板属性：改模板 JSON 后整体 update（与引擎自己的撤销同一路径），再手动记一条历史
 */

/** 首批开放的元素（不含 html） */
export const DESIGN_ELEMENT_TYPES = [
  {
    type: 'text',
    title: '文本',
    icon: 'ep:document',
    options: { width: 120, height: 16, title: '文本' }
  },
  {
    type: 'longText',
    title: '长文本',
    icon: 'ep:tickets',
    options: { width: 220, height: 42, title: '长文本' }
  },
  {
    type: 'table',
    title: '表格',
    icon: 'ep:grid',
    options: {
      width: 300,
      height: 50,
      columns: [
        [
          { title: '列 1', field: 'col1', width: 150, align: 'left' },
          { title: '列 2', field: 'col2', width: 150, align: 'left' }
        ]
      ]
    }
  },
  { type: 'image', title: '图片', icon: 'ep:picture', options: { width: 80, height: 80 } },
  {
    type: 'barcode',
    title: '条形码',
    icon: 'ep:menu',
    options: {
      width: 160,
      height: 46,
      title: '条形码',
      testData: '123456789',
      barcodeType: 'code128'
    }
  },
  {
    type: 'qrcode',
    title: '二维码',
    icon: 'ep:full-screen',
    options: { width: 64, height: 64, title: '二维码', testData: 'qrcode', qrCodeLevel: 0 }
  },
  { type: 'hline', title: '横线', icon: 'ep:minus', options: { width: 200, height: 9 } },
  { type: 'vline', title: '竖线', icon: 'ep:more', options: { width: 9, height: 90 } },
  { type: 'rect', title: '矩形', icon: 'ep:crop', options: { width: 100, height: 50 } },
  { type: 'oval', title: '椭圆', icon: 'ep:circle-check', options: { width: 60, height: 60 } }
] as const

export type DesignElementType = (typeof DESIGN_ELEMENT_TYPES)[number]['type']

/**
 * 不转义的属性：字段名与图片地址已由安全校验限定，原样交给引擎；
 * 页码格式原样交给引擎，由宿主替换的页码格式化在写入前按纯文本转义（只转义一次，预览同此）
 */
const RAW_KEYS = new Set(['field', 'src', 'columnId', 'paperNumberFormat'])

/**
 * 设计器只编辑单面板：上游 PrintTemplate.update 只更新、追加面板，不删除多出的面板，
 * 多面板模板换入后旧面板会留在画布并被打印。打开与导入时拒绝多面板
 */
const assertSinglePanel = (content: PrintContent) => {
  const count = content?.template?.panels?.length ?? 0
  if (count !== 1) {
    throw new Error(`设计器暂只支持单面板模板，当前模板有 ${count} 个面板`)
  }
}

const unescapeHtml = (value: string) =>
  value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')

const isRecord = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 递归转换值里的字符串，RAW_KEYS 下的值保持原样 */
const mapStrings = (value: any, fn: (text: string) => string): any => {
  if (typeof value === 'string') {
    return fn(value)
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapStrings(item, fn))
  }
  if (isRecord(value)) {
    const result: Record<string, any> = {}
    for (const [key, item] of Object.entries(value)) {
      result[key] = RAW_KEYS.has(key) ? item : mapStrings(item, fn)
    }
    return result
  }
  return value
}

/** 表格的测试数据是 JSON 字符串：转义里面的值，保持 JSON 可解析 */
const mapTableTestData = (value: unknown, fn: (text: string) => string) => {
  if (typeof value !== 'string') {
    return value
  }
  try {
    return JSON.stringify(mapStrings(JSON.parse(value), fn))
  } catch {
    return fn(value)
  }
}

/** 只保留允许的属性，丢弃的属性位置记入 dropped */
const pick = (
  source: Record<string, any>,
  allowed: Set<string>,
  path: string,
  dropped: string[]
) => {
  const result: Record<string, any> = {}
  for (const [key, value] of Object.entries(source || {})) {
    if (allowed.has(key)) {
      result[key] = value
    } else {
      dropped.push(`${path}.${key}`)
    }
  }
  return result
}

/** 模板 → 交给引擎设计的 JSON：只保留允许的属性，文字转义 */
export const toEngineTemplate = (content: PrintContent, dropped: string[] = []) => {
  const valid = validatePrintContent(content)
  const panels = valid.template.panels.map((panel: any, panelIndex: number) => {
    const panelPath = `template.panels[${panelIndex}]`
    const result: Record<string, any> = mapStrings(
      pick(panel, PANEL_KEYS, panelPath, dropped),
      escapeHtml
    )
    result.printElements = (panel.printElements || []).map((element: any, elementIndex: number) => {
      const elementPath = `${panelPath}.printElements[${elementIndex}]`
      const type = element.printElementType.type
      const raw = pick(element.options || {}, OPTION_KEYS, `${elementPath}.options`, dropped)
      if (Array.isArray(raw.columns)) {
        raw.columns = raw.columns.map((row: any[], rowIndex: number) =>
          row.map((column, columnIndex) =>
            pick(
              column,
              COLUMN_KEYS,
              `${elementPath}.options.columns[${rowIndex}][${columnIndex}]`,
              dropped
            )
          )
        )
      }
      const testData = raw.testData
      const options = mapStrings(raw, escapeHtml)
      if (type === 'table' && testData !== undefined) {
        options.testData = mapTableTestData(testData, escapeHtml)
      }
      return {
        options,
        printElementType: { type, title: escapeHtml(String(element.printElementType.title ?? '')) }
      }
    })
    return result
  })
  return {
    panels
  }
}

/** 空字段即未绑定：去掉 field 键（后端不接受空字段，如序号列、刚新增未选字段的列） */
const dropEmptyField = (options: Record<string, any>) => {
  if (options.field === '' || options.field === null) {
    delete options.field
  }
  if (Array.isArray(options.columns)) {
    options.columns.forEach(
      (row: any) => Array.isArray(row) && row.forEach((column) => column && dropEmptyField(column))
    )
  }
  return options
}

/** 引擎 getJson → 保存用的模板：反转义文字、去掉空字段 */
export const fromEngineTemplate = (json: { panels: any[] }) => ({
  panels: json.panels.map((panel) => {
    const { printElements, ...rest } = panel
    return {
      ...mapStrings(rest, unescapeHtml),
      printElements: (printElements || []).map((element: any) => {
        const type = element.printElementType?.type
        const testData = element.options?.testData
        const options = dropEmptyField(mapStrings(element.options || {}, unescapeHtml))
        if (type === 'table' && testData !== undefined) {
          options.testData = mapTableTestData(testData, unescapeHtml)
        }
        return {
          options,
          printElementType: {
            type,
            title: unescapeHtml(String(element.printElementType?.title ?? ''))
          }
        }
      })
    }
  })
})

/** 选中的元素在模板 JSON 中的位置与属性快照（属性已反转义） */
export interface DesignSelection {
  index: number
  type: string
  title: string
  options: Record<string, any>
  optionNames: string[] // 引擎对该元素开放、且在允许清单里的属性名
}

export interface DesignerCallbacks {
  onSelect: (selection: DesignSelection | null) => void // 选区变化：null 表示没有选中元素（显示纸张属性）
  onChange: () => void // 画布内容变化（拖拽、改属性、撤销等）
}

const PX_TO_PT = 0.75
const MM_TO_PT = 72 / 25.4

const FOOTER_KEYS = [
  'paperFooter',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter'
] // 页脚线与按页覆盖的页脚线（首页、偶数页、奇数页、尾页），单位 pt

const isNumberValue = (value: unknown) =>
  value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))

/**
 * 纸张尺寸变化后按新纸张约束页眉线、页脚线与页码位置（引擎不会自己调整，A4 的页脚线 ~842pt 切到 40×30 标签后仍在纸外）：
 * 1. 页脚线（含按页覆盖）：原来在旧纸张底部的跟到新纸张底部，超出新纸张的收到底部；
 * 2. 页眉线不低于页脚线，否则归零；
 * 3. 页码位置：原来在旧纸张的缺省位置（距右 30pt、距底 22pt）或超出新纸张的，改到新纸张的缺省位置。
 *    这里写明确的值：设计态面板更新时页码位置缺省不会重算；
 * 4. 元素纵向收进页脚线以内（top + height ≤ 页脚线；比内容区高的从顶部开始并压到内容区高度）：
 *    设计态的表格起点低于页脚线时引擎取不到首页目标直接报错，比内容区高时分页不收敛，画布打不开
 */
const fitPanelToPaper = (panel: Record<string, any>, before: { width: number; height: number }) => {
  const oldBottom = before.height * MM_TO_PT
  const oldRight = before.width * MM_TO_PT
  const bottom = Math.round(panel.height * MM_TO_PT)
  const right = Math.round(panel.width * MM_TO_PT)
  for (const key of FOOTER_KEYS) {
    if (!isNumberValue(panel[key])) {
      continue
    }
    const value = Number(panel[key])
    if (Math.abs(value - oldBottom) <= 1 || value > bottom) {
      panel[key] = bottom
    }
  }
  const footer = isNumberValue(panel.paperFooter) ? Number(panel.paperFooter) : bottom
  if (isNumberValue(panel.paperHeader) && Number(panel.paperHeader) >= footer) {
    panel.paperHeader = 0
  }
  const top = Number(panel.paperNumberTop)
  if (
    !isNumberValue(panel.paperNumberTop) ||
    Math.abs(top - (oldBottom - 22)) <= 1 ||
    top > bottom - 10
  ) {
    panel.paperNumberTop = Math.max(0, bottom - 22)
  }
  const left = Number(panel.paperNumberLeft)
  if (
    !isNumberValue(panel.paperNumberLeft) ||
    Math.abs(left - (oldRight - 30)) <= 1 ||
    left > right - 10
  ) {
    panel.paperNumberLeft = Math.max(0, right - 30)
  }
  for (const element of panel.printElements || []) {
    const options = element?.options
    if (!options || !isNumberValue(options.top)) {
      continue
    }
    const height = isNumberValue(options.height) ? Number(options.height) : 0
    if (Number(options.top) + height <= footer) {
      continue
    }
    if (height > footer) {
      options.top = 0
      options.height = footer
    } else {
      options.top = Math.max(0, footer - height)
    }
  }
}

export class PrintDesigner {
  readonly host: HiprintHost
  readonly droppedKeys: string[] = [] // 打开时未交给引擎的属性位置（无害的额外属性不交给引擎，保存后不再保留）
  private hiprint: any
  private template: any
  private selected: any = null
  private readonly callbacks: DesignerCallbacks
  private readonly offs: Array<() => void> = []

  constructor(container: HTMLElement, runtime: HiprintRuntimeSource, callbacks: DesignerCallbacks) {
    this.host = new HiprintHost(container, { runtime, cspMode: 'strict' })
    this.callbacks = callbacks
  }

  private get win(): any {
    return this.host.window
  }

  /** 加载运行时并进入设计态 */
  async mount(content: PrintContent) {
    assertSinglePanel(content)
    this.hiprint = await this.host.load()
    this.applyDesignStyle()
    this.bindDrop()
    this.create(toEngineTemplate(content, this.droppedKeys))
  }

  private create(template: { panels: any[] }) {
    const container = this.host.previewElement
    container.innerHTML = ''
    this.offs.splice(0).forEach((off) => off())
    this.template = new this.hiprint.PrintTemplate({
      template: this.host.adopt(template),
      history: true,
      onDataChanged: () => this.handleChange()
    })
    this.template.design('#aj-hiprint-preview', { grid: true })
    const event = this.win.hinnn.event
    const on = (key: string, handler: (...args: any[]) => void) => {
      event.on(key, handler)
      this.offs.push(() => event.off?.(key, handler))
    }
    on(this.template.getPrintElementSelectEventKey(), (payload: any) =>
      this.select(payload?.printElement)
    )
    on('clearSettingContainer', () => this.select(null))
    // 引擎自带的快捷键撤销、重做：画布整体刷新后旧的元素对象作废
    on(`hiprintTemplateDataShortcutKey_${this.template.id}`, () => {
      this.select(null)
      this.callbacks.onChange()
    })
  }

  /** 设计态的宿主样式：画布居中、留白 */
  private applyDesignStyle() {
    const doc: Document = this.win.document
    if (doc.getElementById('aj-hiprint-design-style')) {
      return
    }
    const style = doc.createElement('style')
    style.id = 'aj-hiprint-design-style'
    style.textContent =
      '#aj-hiprint-preview{padding:24px;min-height:100%;box-sizing:border-box}' +
      '#aj-hiprint-preview .hiprint-printPaper{margin:0 auto;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.18)}' +
      // 引擎的表格拖动手柄默认是盖住首个表头单元格的红块：移到表格左外侧，缩小、半透明
      '.design .hiprint-printElement-table-handle{left:-14px;top:0;width:12px;height:12px;background:rgba(64,158,255,.75);border-radius:2px;cursor:move}'
    doc.head.appendChild(style)
  }

  /** 元素面板拖进画布（HTML5 拖放，数据里只带元素类型或字段） */
  private bindDrop() {
    const doc: Document = this.win.document
    doc.addEventListener('dragover', (event) => {
      if (event.dataTransfer?.types.includes('application/x-aj-print-element')) {
        event.preventDefault()
      }
    })
    doc.addEventListener('drop', (event) => {
      const raw = event.dataTransfer?.getData('application/x-aj-print-element')
      if (!raw) {
        return
      }
      event.preventDefault()
      const paper = doc.querySelector('.hiprint-printPaper') as HTMLElement | null
      if (!paper) {
        return
      }
      const rect = paper.getBoundingClientRect()
      const left = Math.max(0, Math.round((event.clientX - rect.left) * PX_TO_PT))
      const top = Math.max(0, Math.round((event.clientY - rect.top) * PX_TO_PT))
      try {
        const payload = JSON.parse(raw)
        this.addElement(payload.type, { left, top, ...(payload.options || {}) })
      } catch {
        // 不是本页拖入的数据，忽略
      }
    })
  }

  private handleChange() {
    // 拖拽、缩放、改属性后刷新选区快照
    if (this.selected) {
      this.callbacks.onSelect(this.snapshot(this.selected))
    }
    this.callbacks.onChange()
  }

  private select(element: any) {
    this.selected = element || null
    this.callbacks.onSelect(element ? this.snapshot(element) : null)
  }

  /** 设计器编辑的面板：只有一个（见 assertSinglePanel），与 readJson().panels[0] 对应 */
  private panel() {
    return this.template.printPanels[0]
  }

  private snapshot(element: any): DesignSelection {
    const index = this.panel().printElements.indexOf(element)
    const type = element.printElementType?.type
    const config = element.getConfigOptions?.() || {}
    const names: string[] = []
    const collect = (option: any) => option && !option.hidden && names.push(option.name)
    if (Array.isArray(config.tabs)) {
      config.tabs.forEach((tab: any) => (tab.options || []).forEach(collect))
    } else {
      ;(config.supportOptions || []).forEach(collect)
    }
    const entity = this.readJson().panels[0].printElements[index] || { options: {} }
    return {
      index,
      type,
      title: entity.printElementType?.title || type,
      options: entity.options,
      optionNames: [...new Set(names)].filter((name) => OPTION_KEYS.has(name))
    }
  }

  /** 当前模板（已反转义、未校验） */
  readJson() {
    return fromEngineTemplate(JSON.parse(JSON.stringify(this.template.getJson())))
  }

  /** 保存用的模板内容：反转义、校验，纸张写进外层 */
  getContent(): PrintContent {
    const template = this.readJson()
    const first = template.panels[0]
    return validatePrintContent(
      wrapPrintContent(template, { width: first.width, height: first.height })
    )
  }

  /** 改普通属性：值为空时恢复默认 */
  setOption(key: string, value: any) {
    if (!this.selected || !OPTION_KEYS.has(key)) {
      return
    }
    const engineValue =
      value === '' || value === null || value === undefined
        ? undefined
        : typeof value === 'string' && !RAW_KEYS.has(key)
          ? this.selected.printElementType?.type === 'table' && key === 'testData'
            ? mapTableTestData(value, escapeHtml)
            : escapeHtml(value)
          : value
    // 未打开引擎自带的属性面板时，updateOption 回写面板控件会读到 undefined，这里给空列表
    if (!this.selected._printElementOptionTabs) {
      this.selected._printElementOptionTabs = []
    }
    this.selected.updateOption(key, engineValue)
  }

  /** 改模板 JSON 后整体刷新画布，并记一条撤销历史；changeElement 返回 false 时不改 */
  private updateJson(type: string, change: (template: { panels: any[] }) => number | void) {
    const json = this.readJson()
    const keepIndex = change(json)
    this.template.update(this.host.adopt(toEngineTemplate(this.wrap(json))))
    this.win.hinnn.event.trigger(`hiprintTemplateDataChanged_${this.template.id}`, type)
    const elements = this.panel().printElements
    const next = typeof keepIndex === 'number' ? elements[keepIndex] : null
    this.select(next)
    if (next?.designTarget?.length) {
      next.designTarget[0].click?.()
    }
  }

  private wrap(template: { panels: any[] }): PrintContent {
    return wrapPrintContent(template, {
      width: template.panels[0].width,
      height: template.panels[0].height
    })
  }

  /** 位置与尺寸（pt） */
  setGeometry(patch: { left?: number; top?: number; width?: number; height?: number }) {
    if (!this.selected) {
      return
    }
    const index = this.panel().printElements.indexOf(this.selected)
    this.updateJson('位置尺寸', (json) => {
      Object.assign(json.panels[0].printElements[index].options, patch)
      return index
    })
  }

  /** 表格列（二维数组，多行表头） */
  setColumns(columns: any[][]) {
    if (!this.selected) {
      return
    }
    const index = this.panel().printElements.indexOf(this.selected)
    this.updateJson('表格列', (json) => {
      json.panels[0].printElements[index].options.columns = columns
      return index
    })
  }

  /** 新增元素（默认放在左上），新增后选中 */
  addElement(type: DesignElementType, options: Record<string, any> = {}) {
    const preset = DESIGN_ELEMENT_TYPES.find((item) => item.type === type)
    if (!preset) {
      return
    }
    this.updateJson('新增', (json) => {
      const elements = json.panels[0].printElements
      elements.push({
        options: { left: 20, top: 20, ...JSON.parse(JSON.stringify(preset.options)), ...options },
        printElementType: { type, title: preset.title }
      })
      return elements.length - 1
    })
  }

  /** 删除选中的元素 */
  deleteSelected() {
    if (!this.selected) {
      return
    }
    const index = this.panel().printElements.indexOf(this.selected)
    this.updateJson('删除', (json) => {
      json.panels[0].printElements.splice(index, 1)
    })
  }

  /** 纸张与面板属性（含页码、页眉页脚线、水印、面板排列） */
  getPanelOptions(): Record<string, any> {
    const { printElements: _ignored, ...panel } = this.readJson().panels[0]
    return panel
  }

  setPanelOptions(patch: Record<string, any>) {
    this.updateJson('纸张', (json) => {
      const panel = json.panels[0]
      const before = { width: panel.width, height: panel.height }
      for (const [key, value] of Object.entries(patch)) {
        if (!PANEL_KEYS.has(key)) {
          continue
        }
        if (value === '' || value === null || value === undefined) {
          delete panel[key]
        } else {
          panel[key] = value
        }
      }
      if (panel.width !== before.width || panel.height !== before.height) {
        fitPanelToPaper(panel, before)
      }
    })
  }

  /** 导入的模板：替换画布内容（未保存），记一条历史；多面板直接拒绝，画布不变 */
  replace(content: PrintContent) {
    assertSinglePanel(content)
    const dropped: string[] = []
    const template = toEngineTemplate(content, dropped)
    this.template.update(this.host.adopt(template))
    this.win.hinnn.event.trigger(`hiprintTemplateDataChanged_${this.template.id}`, '导入')
    this.select(null)
    return dropped
  }

  undo() {
    this.template.undo()
    this.select(null)
    this.callbacks.onChange()
  }

  redo() {
    this.template.redo()
    this.select(null)
    this.callbacks.onChange()
  }

  /** 撤销、重做的可用状态 */
  historyState() {
    const list = this.template?.historyList || []
    const pos = this.template?.historyPos ?? 0
    return {
      canUndo: pos > 0,
      canRedo: pos < list.length - 1
    }
  }

  /** 画布缩放（只影响显示） */
  zoom(scale: number) {
    this.template.zoom(scale)
  }

  destroy() {
    this.offs.splice(0).forEach((off) => off())
    this.host.destroy()
  }
}
