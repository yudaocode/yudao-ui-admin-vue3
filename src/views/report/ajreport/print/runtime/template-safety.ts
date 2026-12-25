/**
 * 打印模板内容的结构与安全边界，以及交给 HiPrint 引擎前的归一化。
 *
 * 模板内容（content 列）只含 paper（纸张宽高，毫米）与 template（HiPrint 的 getJson()）；其它外层键不读。
 * 最低边界，前端渲染与后端保存都要守：
 * 1. 结构：panels 非空，元素类型只允许 text、longText、table、image、barcode、qrcode、hline、vline、rect、oval（不开放 html）；
 * 2. 不执行模板携带的脚本：formatter、styler 一类函数字符串一律拒绝；页码格式只放行 ${paperNo}、${paperCount} 占位符；
 * 3. 不插入模板携带的 HTML：交给引擎的模板文字（标题、测试数据、表头等）一律转义；
 * 4. 数据当文本：字段值转义后再交给引擎（引擎用 jQuery .html() 写入）；条码、二维码、图片字段改走别名取原值，避免转义破坏内容；
 * 5. 图片地址受控：只允许本站相对路径、http(s) 与栅格图片的 data URL，宿主 iframe 的 CSP 再限制可加载的来源。
 * 允许无害的额外属性，但未知属性不交给引擎。
 */

export interface PrintPaper {
  width: number // 纸张宽、高，毫米
  height: number
}

/** 打印模板内容（content 列的 JSON） */
export interface PrintContent {
  paper?: PrintPaper
  template: { panels: any[]; [key: string]: any }
  [key: string]: any
}

/** 内容不合法：path 指出 JSON 中的位置 */
export class PrintContentError extends Error {
  constructor(
    message: string,
    readonly path: string
  ) {
    super(`${path}：${message}`)
    this.name = 'PrintContentError'
  }
}

export const PRINT_ELEMENT_TYPES = [
  'text',
  'longText',
  'table',
  'image',
  'barcode',
  'qrcode',
  'hline',
  'vline',
  'rect',
  'oval'
] as const

const TEXT_TYPES = ['text', 'barcode', 'qrcode']
const TABLE_TEXT_TYPES = ['text', 'barcode', 'qrcode', 'image', 'sequence']
const FIELD_PATTERN = /^[A-Za-z0-9_一-龥.-]+$/

export const PANEL_KEYS = new Set([
  'index',
  'name',
  'paperType',
  'width',
  'height',
  'paperHeader',
  'paperFooter',
  'paperNumberLeft',
  'paperNumberTop',
  'paperNumberDisabled',
  'paperNumberContinue',
  'paperNumberFormat',
  'rotate',
  'scale',
  'orient',
  'topOffset',
  'leftOffset',
  'fontFamily',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter',
  'panelPaperRule',
  'panelPageRule',
  'panelLayoutOptions',
  'watermarkOptions',
  // 元素列表单独归一化
  'printElements'
]) // 交给引擎的面板属性（设计器属性面板按这份清单覆盖）

export const OPTION_KEYS = new Set([
  'left',
  'top',
  'width',
  'height',
  'right',
  'bottom',
  'vCenter',
  'hCenter',
  'title',
  'field',
  'testData',
  'src',
  'fit',
  'textType',
  'dataType',
  'format',
  'align',
  'vAlign',
  'halign',
  'textAlign',
  'textContentVerticalAlign',
  'textContentWrap',
  'textDecoration',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'letterSpacing',
  'lineHeight',
  'color',
  'backgroundColor',
  'borderLeft',
  'borderTop',
  'borderRight',
  'borderBottom',
  'borderWidth',
  'borderColor',
  'borderStyle',
  'borderRadius',
  'contentPaddingLeft',
  'contentPaddingTop',
  'contentPaddingRight',
  'contentPaddingBottom',
  'paddingLeft',
  'paddingRight',
  'hideTitle',
  'showCodeTitle',
  'upperCase',
  'longTextIndent',
  'leftSpaceRemoved',
  'lHeight',
  'transform',
  'zIndex',
  'fixed',
  'axis',
  'pageBreak',
  'showInPage',
  'unShowInPage',
  'barcodeMode',
  'barcodeType',
  'barColor',
  'barWidth',
  'barAutoWidth',
  'barTextMode',
  'qrcodeType',
  'qrCodeLevel',
  'columns',
  'maxRows',
  'autoCompletion',
  'tableBorder',
  'tableHeaderBorder',
  'tableHeaderCellBorder',
  'tableHeaderRowHeight',
  'tableHeaderBackground',
  'tableHeaderFontSize',
  'tableHeaderFontWeight',
  'tableHeaderRepeat',
  'tableFooterRepeat',
  'tableBodyRowHeight',
  'tableBodyRowBorder',
  'tableBodyCellBorder',
  'tableFooterBorder',
  'tableFooterCellBorder',
  'tableColumnHeight',
  'tableQRCodeLevel',
  'tableBarcodeMode',
  'tableTextType',
  'gridColumns',
  'gridColumnsGutter',
  'gridColumnsDirection',
  'groupFields',
  'groupSequenceContinue',
  'rowsColumnsMergeClean'
]) // 交给引擎的元素属性（按 0.0.62 hiprint.config.js 的选项名，去掉函数类与 html 内容；设计器属性面板按这份清单覆盖）

export const COLUMN_KEYS = new Set([
  'title',
  'descTitle',
  'field',
  'width',
  'align',
  'halign',
  'vAlign',
  'colspan',
  'rowspan',
  'checked',
  'columnId',
  'fixed',
  'tableTextType',
  'tableBarcodeMode',
  'tableQRCodeLevel',
  'tableColumnHeight',
  // 表格条码列下方显示条码值（上游按真值判断；文字已由宿主 iframe 按纯文本写入）
  'showCodeTitle',
  'tableSummary',
  'tableSummaryTitle',
  'tableSummaryText',
  'tableSummaryAlign',
  'tableSummaryColspan',
  'tableSummaryNumFormat',
  'upperCase'
]) // 交给引擎的表格列属性（设计器属性面板按这份清单覆盖）

const isPlainObject = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** formatter、styler 一类的函数字符串键（含 formatter2、footerFormatter、rowStyler 等）与引擎会 eval 的键 */
export const isScriptKey = (key: string) => {
  const lower = key.toLowerCase()
  return (
    /(formatter|styler)\d*$/.test(lower) || lower === 'stylerheader' || lower === 'rowscolumnsmerge'
  )
}

const hasValue = (value: unknown) => value !== null && value !== undefined && value !== ''

/** 页码格式：只放行 ${paperNo}、${paperCount} 占位符，其余不得有反引号、$、反斜杠、花括号 */
export const isSafePaperNumberFormat = (value: unknown) =>
  typeof value === 'string' &&
  !/[`$\\{}]/.test(value.replace(/\$\{paperNo\}|\$\{paperCount\}/g, ''))

/**
 * 图片地址：空、本站相对路径、http(s)、栅格图片 data URL。
 * 路径与 http(s) 地址不得含空白、引号、尖括号、反斜杠、反引号（引擎把地址拼进 img 标签与 CSS url()，宿主另在写入处安全赋值）
 */
export const isSafeImageSrc = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return true
  }
  if (typeof value !== 'string') {
    return false
  }
  const src = value.trim()
  if (src.startsWith('data:')) {
    return /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(src)
  }
  if (/[\s"'<>\\`]/.test(src)) {
    return false
  }
  // 以 // 开头会被浏览器当成协议相对地址
  if (src.startsWith('/')) {
    return !src.startsWith('//')
  }
  return /^https?:\/\//i.test(src)
}

/** 校验对象不含函数格式化、样式函数等脚本属性 */
const checkScriptKeys = (value: Record<string, any>, path: string) => {
  for (const [key, item] of Object.entries(value)) {
    if (isScriptKey(key) && hasValue(item)) {
      throw new PrintContentError('不允许模板携带脚本（函数格式化、样式函数）', `${path}.${key}`)
    }
  }
}

/** 字段可不写；写了就不能为空 */
const checkField = (value: unknown, path: string) => {
  if (value === undefined || value === null) {
    return
  }
  if (typeof value !== 'string' || !FIELD_PATTERN.test(value)) {
    throw new PrintContentError('字段名只能包含字母、数字、中文、下划线、点与短横线', path)
  }
}

/** 校验表格列：二维对象数组，字段、单元格类型合法且不含脚本 */
const checkColumns = (columns: unknown, path: string) => {
  if (columns === undefined || columns === null) {
    return
  }
  if (!Array.isArray(columns)) {
    throw new PrintContentError('表格列必须是数组', path)
  }
  columns.forEach((row, rowIndex) => {
    if (!Array.isArray(row)) {
      throw new PrintContentError('表格列必须是二维数组', `${path}[${rowIndex}]`)
    }
    row.forEach((column, columnIndex) => {
      const columnPath = `${path}[${rowIndex}][${columnIndex}]`
      if (!isPlainObject(column)) {
        throw new PrintContentError('表格列必须是对象', columnPath)
      }
      checkScriptKeys(column, columnPath)
      checkField(column.field, `${columnPath}.field`)
      if (hasValue(column.tableTextType) && !TABLE_TEXT_TYPES.includes(column.tableTextType)) {
        throw new PrintContentError('不支持的单元格类型', `${columnPath}.tableTextType`)
      }
    })
  })
}

/**
 * 校验模板内容；不合法时抛 PrintContentError（带位置）。导入、渲染前都调用，后端保存时另做同样的校验。
 * 返回值是原对象（不改动、允许无害的额外属性）。
 */
export const validatePrintContent = (content: unknown): PrintContent => {
  if (!isPlainObject(content)) {
    throw new PrintContentError('模板内容必须是 JSON 对象', '$')
  }
  if (content.paper !== undefined) {
    const paper = content.paper
    if (!isPlainObject(paper) || !(paper.width > 0) || !(paper.height > 0)) {
      throw new PrintContentError('纸张宽高必须是正数（毫米）', 'paper')
    }
  }
  const template = content.template
  if (!isPlainObject(template)) {
    throw new PrintContentError('缺少模板定义', 'template')
  }
  const panels = template.panels
  if (!Array.isArray(panels) || panels.length === 0) {
    throw new PrintContentError('至少需要一个面板', 'template.panels')
  }
  panels.forEach((panel, panelIndex) => {
    const panelPath = `template.panels[${panelIndex}]`
    if (!isPlainObject(panel)) {
      throw new PrintContentError('面板必须是对象', panelPath)
    }
    checkScriptKeys(panel, panelPath)
    if (
      panel.paperNumberFormat !== undefined &&
      !isSafePaperNumberFormat(panel.paperNumberFormat)
    ) {
      throw new PrintContentError(
        '页码格式只允许文字与 ${paperNo}、${paperCount} 占位符',
        `${panelPath}.paperNumberFormat`
      )
    }
    const elements = panel.printElements ?? []
    if (!Array.isArray(elements)) {
      throw new PrintContentError('元素列表必须是数组', `${panelPath}.printElements`)
    }
    elements.forEach((element, elementIndex) => {
      const elementPath = `${panelPath}.printElements[${elementIndex}]`
      if (!isPlainObject(element)) {
        throw new PrintContentError('元素必须是对象', elementPath)
      }
      const type = element.printElementType?.type
      if (!(PRINT_ELEMENT_TYPES as readonly string[]).includes(type)) {
        throw new PrintContentError(
          `不支持的元素类型 ${type ?? '（缺失）'}`,
          `${elementPath}.printElementType.type`
        )
      }
      if (isPlainObject(element.printElementType)) {
        checkScriptKeys(element.printElementType, `${elementPath}.printElementType`)
      }
      const options = element.options ?? {}
      const optionsPath = `${elementPath}.options`
      if (!isPlainObject(options)) {
        throw new PrintContentError('元素属性必须是对象', optionsPath)
      }
      checkScriptKeys(options, optionsPath)
      checkField(options.field, `${optionsPath}.field`)
      if (hasValue(options.textType) && !TEXT_TYPES.includes(options.textType)) {
        throw new PrintContentError('不支持的文本类型', `${optionsPath}.textType`)
      }
      if (!isSafeImageSrc(options.src)) {
        throw new PrintContentError(
          '图片地址只允许本站路径、http(s) 或栅格图片 data URL',
          `${optionsPath}.src`
        )
      }
      checkColumns(options.columns, `${optionsPath}.columns`)
    })
  })
  return content as PrintContent
}

/** 把字符串按文本转义，交给引擎的 .html() 时不再被解析成标签 */
export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** 递归转义值里的字符串 */
const escapeDeep = (value: any): any => {
  if (typeof value === 'string') {
    return escapeHtml(value)
  }
  if (Array.isArray(value)) {
    return value.map(escapeDeep)
  }
  if (isPlainObject(value)) {
    // Object.fromEntries 按自有属性定义，不会触发 __proto__ 的 setter
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, escapeDeep(item)]))
  }
  return value
}

/** 只取自有属性，不读到原型链上的 constructor、toString 等 */
const ownValue = (value: any, key: string) =>
  value != null && Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined

/** 按点分路径取值；路径落在数组上且不是下标时取首行（单值绑 明细.字段 取首行，表格绑 明细 取全部行） */
const getPath = (data: any, path: string) =>
  path.split('.').reduce((current, key) => {
    if (current == null) {
      return undefined
    }
    if (Array.isArray(current) && !/^\d+$/.test(key)) {
      return ownValue(current[0], key)
    }
    return ownValue(current, key)
  }, data)

const toRawText = (value: unknown) => (value === null || value === undefined ? '' : String(value))

/** 原值别名：条码、二维码、图片取原值；表格内的按行取 */
interface RawAlias {
  alias: string
  path: string
  image: boolean
}
interface TableRawAlias {
  tablePath: string // 表格绑定的数据路径
  columns: RawAlias[]
}

/** 交给引擎的模板与数据准备计划 */
export interface PreparedPrint {
  template: { panels: any[] } // HiPrint 的 template（已归一化）
  droppedKeys: string[] // 被丢弃（未交给引擎）的属性位置，供提示
  prepareData: (data: Record<string, any> | Record<string, any>[]) => any // 按同一份计划准备数据：单条传对象，批量传数组（每条一份，页码续排）
  imageSources: (prepared: any) => string[] // 模板与已准备数据引用的图片地址（不含 data URL），下载 PDF 前转 data URL 用
  replaceImages: (
    prepared: any,
    images: Map<string, string>
  ) => { template: { panels: any[] }; data: any } // 按映射替换模板与已准备数据里的图片地址（映射里没有的保持原样），返回新的模板与数据，原对象不改
}

/** 只保留允许的属性并逐个转换，丢弃的属性位置记入 dropped */
const pickKeys = (
  source: Record<string, any>,
  allowed: Set<string>,
  path: string,
  dropped: string[],
  transform: (key: string, value: any) => any
) => {
  const result: Record<string, any> = {}
  for (const [key, value] of Object.entries(source)) {
    if (!allowed.has(key)) {
      dropped.push(`${path}.${key}`)
      continue
    }
    result[key] = transform(key, value)
  }
  return result
}

/** 模板文字一律转义；field、src 已校验，保持原样 */
const engineValue = (key: string, value: any) => {
  if (key === 'field' || key === 'src') {
    return value
  }
  return escapeDeep(value)
}

/** 校验并归一化模板，生成交给引擎的模板与数据准备函数 */
export const preparePrint = (content: unknown): PreparedPrint => {
  const valid = validatePrintContent(content)
  const dropped: string[] = []
  const rawAliases: RawAlias[] = []
  const tableAliases: TableRawAlias[] = []
  /** 文本、长文本的字段别名：引擎取值用 `|| ''`，0 与 false 会变空白，这里转成对应字符串 */
  const textAliases: { alias: string; path: string }[] = []
  // 别名不能与引擎可能读到的用户键同名：先收集模板里所有 field 路径（元素与表格列）的各段，分配时跳过
  const reservedKeys = new Set<string>()
  const reserveField = (field: unknown) => {
    if (typeof field !== 'string' || !field) {
      return
    }
    for (const key of field.split('.')) reservedKeys.add(key)
  }
  for (const panel of valid.template.panels) {
    for (const element of panel.printElements ?? []) {
      reserveField(element.options?.field)
      if (Array.isArray(element.options?.columns)) {
        for (const row of element.options.columns) {
          if (!Array.isArray(row)) {
            continue
          }
          for (const column of row) reserveField(column?.field)
        }
      }
    }
  }
  let aliasIndex = 0
  const nextAlias = () => {
    let alias = `__ajRaw${aliasIndex++}`
    while (reservedKeys.has(alias)) alias = `__ajRaw${aliasIndex++}`
    return alias
  }

  const panels = valid.template.panels.map((panel, panelIndex) => {
    const panelPath = `template.panels[${panelIndex}]`
    const result = pickKeys(panel, PANEL_KEYS, panelPath, dropped, engineValue)
    if (panel.paperNumberFormat !== undefined) {
      result.paperNumberFormat = panel.paperNumberFormat
    }
    result.printElements = (panel.printElements ?? []).map((element: any, elementIndex: number) => {
      const elementPath = `${panelPath}.printElements[${elementIndex}]`
      const type = element.printElementType.type
      const options = pickKeys(
        element.options ?? {},
        OPTION_KEYS,
        `${elementPath}.options`,
        dropped,
        engineValue
      )
      const rawType =
        type === 'barcode' ||
        type === 'qrcode' ||
        type === 'image' ||
        (type === 'text' && (options.textType === 'barcode' || options.textType === 'qrcode'))
      if (rawType && options.field) {
        const alias = nextAlias()
        rawAliases.push({ alias, path: options.field, image: type === 'image' })
        options.field = alias
      } else if (
        (type === 'text' || type === 'longText') &&
        options.field &&
        // 日期格式化按 new Date(String(值)) 解析，"0" 会被解析成日期，保持引擎原行为
        options.dataType !== 'datetime'
      ) {
        const alias = nextAlias()
        textAliases.push({ alias, path: options.field })
        options.field = alias
      }
      if (type === 'table' && Array.isArray(element.options?.columns)) {
        const columnAliases: RawAlias[] = []
        // 按原始列逐个挑选、转义（options.columns 已被整体转义过一次，不能再转义）
        options.columns = element.options.columns.map((row: any[], rowIndex: number) =>
          row.map((column, columnIndex) => {
            const result = pickKeys(
              column,
              COLUMN_KEYS,
              `${elementPath}.options.columns[${rowIndex}][${columnIndex}]`,
              dropped,
              engineValue
            )
            if (result.field && ['barcode', 'qrcode', 'image'].includes(result.tableTextType)) {
              const alias = nextAlias()
              columnAliases.push({
                alias,
                path: result.field,
                image: result.tableTextType === 'image'
              })
              result.field = alias
            }
            return result
          })
        )
        if (columnAliases.length && options.field) {
          tableAliases.push({ tablePath: options.field, columns: columnAliases })
        }
      }
      return {
        options,
        printElementType: {
          type,
          title: escapeHtml(String(element.printElementType.title ?? ''))
        }
      }
    })
    return result
  })

  const rawValue = (source: any, alias: RawAlias) => {
    const raw = toRawText(getPath(source, alias.path))
    return alias.image && !isSafeImageSrc(raw) ? '' : raw
  }

  const prepareOne = (record: Record<string, any>) => {
    // 取值一律来自原始记录与独立的转义快照（不写别名），最后统一写进输出对象：
    // 用户字段可能恰好叫 __ajRaw0 等，先写别名再从输出对象读取会读到别名值，造成互相覆盖或把原值当文本
    const source = record ?? {}
    const snapshot = escapeDeep(source)
    const result = escapeDeep(source)
    const writes: [Record<string, any>, string, unknown][] = []
    for (const alias of rawAliases) writes.push([result, alias.alias, rawValue(source, alias)])
    for (const alias of textAliases) {
      // 已转义的值；只把 0、false 转成字符串，其余原样（对象等仍按引擎原行为显示）
      const value = getPath(snapshot, alias.path)
      writes.push([result, alias.alias, value === 0 || value === false ? String(value) : value])
    }
    for (const table of tableAliases) {
      const rows = getPath(source, table.tablePath)
      const escapedRows = getPath(result, table.tablePath)
      if (!Array.isArray(rows) || !Array.isArray(escapedRows)) {
        continue
      }
      rows.forEach((row, index) => {
        const target = escapedRows[index]
        if (!isPlainObject(target)) {
          return
        }
        for (const alias of table.columns) writes.push([target, alias.alias, rawValue(row, alias)])
      })
    }
    for (const [target, key, value] of writes) target[key] = value
    return result
  }

  // ========== 图片地址（下载 PDF 前转 data URL） ==========

  const imageColumnAliases = (columns: RawAlias[]) => columns.filter((alias) => alias.image)

  /** 逐个访问模板里图片元素的 src 与数据里的图片别名值；visit 返回新值时写回 */
  const visitImages = (
    template: { panels: any[] },
    data: any,
    visit: (src: string) => string | undefined
  ) => {
    const update = (holder: Record<string, any>, key: string) => {
      const src = holder?.[key]
      if (typeof src !== 'string' || !src || src.startsWith('data:')) {
        return
      }
      const next = visit(src)
      if (next !== undefined) {
        holder[key] = next
      }
    }
    for (const panel of template.panels) {
      for (const element of panel.printElements || []) {
        if (element.printElementType?.type === 'image') {
          update(element.options, 'src')
        }
      }
    }
    for (const record of Array.isArray(data) ? data : [data]) {
      if (!isPlainObject(record)) {
        continue
      }
      for (const alias of rawAliases)
        if (alias.image) {
          update(record, alias.alias)
        }
      for (const table of tableAliases) {
        const rows = getPath(record, table.tablePath)
        if (!Array.isArray(rows)) {
          continue
        }
        for (const row of rows) {
          for (const alias of imageColumnAliases(table.columns)) update(row, alias.alias)
        }
      }
    }
  }

  return {
    template: { panels },
    droppedKeys: dropped,
    prepareData: (data) => (Array.isArray(data) ? data.map(prepareOne) : prepareOne(data)),
    imageSources: (prepared) => {
      const sources = new Set<string>()
      visitImages({ panels }, prepared, (src) => {
        sources.add(src)
        return undefined
      })
      return [...sources]
    },
    replaceImages: (prepared, images) => {
      const template = JSON.parse(JSON.stringify({ panels }))
      const data = JSON.parse(JSON.stringify(prepared ?? {}))
      visitImages(template, data, (src) => images.get(src))
      return {
        template,
        data
      }
    }
  }
}

/** 组装模板内容：纸张 + HiPrint 模板 */
export const wrapPrintContent = (
  template: { panels: any[] },
  paper?: PrintPaper
): PrintContent => ({
  ...(paper ? { paper } : {}),
  template
})
