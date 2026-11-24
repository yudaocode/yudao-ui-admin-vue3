/**
 * 零依赖的最小 xlsx 写出工具（只写不读）。
 * 替代源 widgetTable 导出时动态导入的 xlsx 包：
 *   OOXML（[Content_Types].xml、_rels/.rels、xl/workbook.xml、xl/_rels/workbook.xml.rels、xl/worksheets/sheet1.xml）
 *   + 不压缩（store）的 ZIP 打包，自己计算 CRC32。
 * 字符串用 inlineStr，数字用数值单元格，布尔用 b 单元格，null / undefined 不写单元格。
 */
// TODO @AI：优化代码；
// TODO @AI：uncoss
const encoder = new TextEncoder()

// ---------- CRC32 ----------
let crcTable = null

function getCrcTable() {
  if (crcTable) return crcTable
  crcTable = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    crcTable[n] = c >>> 0
  }
  return crcTable
}

export function crc32(bytes) {
  const table = getCrcTable()
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

// ---------- XML 工具 ----------
// XML 1.0 不允许的控制字符，直接剔除
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g

export function escapeXml(value) {
  return String(value)
    .replace(INVALID_XML_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

// 列序号（0 起）-> 列字母：0 -> A，26 -> AA
function columnName(index) {
  let name = ''
  let n = index + 1
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

// Excel 工作表名限制：不含 []:*?/\，最长 31 字符，不能为空
function safeSheetName(name) {
  const cleaned = String(name == null ? '' : name)
    .replace(/[[\]:*?/\\]/g, '')
    .slice(0, 31)
  return cleaned || 'Sheet1'
}

function cellXml(ref, value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${ref}"><v>${value}</v></c>`
  }
  if (typeof value === 'boolean') {
    return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`
  }
  const text = value instanceof Date ? value.toISOString() : String(value)
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`
}

function buildSheetXml(headers, rows, colWidths) {
  let xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  if (colWidths && colWidths.length) {
    xml += '<cols>'
    colWidths.forEach((width, i) => {
      if (width > 0) {
        xml += `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`
      }
    })
    xml += '</cols>'
  }
  xml += '<sheetData>'
  const allRows = [headers].concat(rows)
  allRows.forEach((row, r) => {
    xml += `<row r="${r + 1}">`
    ;(row || []).forEach((value, c) => {
      xml += cellXml(`${columnName(c)}${r + 1}`, value)
    })
    xml += '</row>'
  })
  xml += '</sheetData></worksheet>'
  return xml
}

// ---------- ZIP（store，不压缩） ----------
function u16(view, offset, value) {
  view.setUint16(offset, value, true)
}

function u32(view, offset, value) {
  view.setUint32(offset, value >>> 0, true)
}

// 固定 DOS 时间：1980-01-01 00:00:00，保证输出可复现
const DOS_TIME = 0
const DOS_DATE = 0x0021 // (年-1980)<<9 | 月<<5 | 日 = 0<<9 | 1<<5 | 1

/**
 * @param {{ name: string, data: Uint8Array }[]} files
 * @returns {Uint8Array}
 */
export function zipStore(files) {
  const entries = files.map((file) => {
    const nameBytes = encoder.encode(file.name)
    return { nameBytes, data: file.data, crc: crc32(file.data), offset: 0 }
  })

  let localSize = 0
  let centralSize = 0
  entries.forEach((e) => {
    localSize += 30 + e.nameBytes.length + e.data.length
    centralSize += 46 + e.nameBytes.length
  })
  const out = new Uint8Array(localSize + centralSize + 22)
  const view = new DataView(out.buffer)

  let pos = 0
  entries.forEach((e) => {
    e.offset = pos
    u32(view, pos, 0x04034b50)
    u16(view, pos + 4, 20) // version needed
    u16(view, pos + 6, 0x0800) // flags：文件名 UTF-8
    u16(view, pos + 8, 0) // method：store
    u16(view, pos + 10, DOS_TIME)
    u16(view, pos + 12, DOS_DATE)
    u32(view, pos + 14, e.crc)
    u32(view, pos + 18, e.data.length)
    u32(view, pos + 22, e.data.length)
    u16(view, pos + 26, e.nameBytes.length)
    u16(view, pos + 28, 0) // extra length
    out.set(e.nameBytes, pos + 30)
    out.set(e.data, pos + 30 + e.nameBytes.length)
    pos += 30 + e.nameBytes.length + e.data.length
  })

  const centralStart = pos
  entries.forEach((e) => {
    u32(view, pos, 0x02014b50)
    u16(view, pos + 4, 20) // version made by
    u16(view, pos + 6, 20) // version needed
    u16(view, pos + 8, 0x0800)
    u16(view, pos + 10, 0)
    u16(view, pos + 12, DOS_TIME)
    u16(view, pos + 14, DOS_DATE)
    u32(view, pos + 16, e.crc)
    u32(view, pos + 20, e.data.length)
    u32(view, pos + 24, e.data.length)
    u16(view, pos + 28, e.nameBytes.length)
    u16(view, pos + 30, 0) // extra length
    u16(view, pos + 32, 0) // comment length
    u16(view, pos + 34, 0) // disk number start
    u16(view, pos + 36, 0) // internal attrs
    u32(view, pos + 38, 0) // external attrs
    u32(view, pos + 42, e.offset)
    out.set(e.nameBytes, pos + 46)
    pos += 46 + e.nameBytes.length
  })

  u32(view, pos, 0x06054b50)
  u16(view, pos + 4, 0) // disk number
  u16(view, pos + 6, 0) // disk with central dir
  u16(view, pos + 8, entries.length)
  u16(view, pos + 10, entries.length)
  u32(view, pos + 12, pos - centralStart)
  u32(view, pos + 16, centralStart)
  u16(view, pos + 20, 0) // comment length
  return out
}

// ---------- xlsx ----------
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/**
 * 生成 xlsx 的字节。
 * @param {Array<string>} headers 表头
 * @param {Array<Array<any>>} rows 二维行数据（与表头列一一对应）
 * @param {{ sheetName?: string, colWidths?: number[] }} [options] colWidths 单位为字符数（Excel 列宽）
 * @returns {Uint8Array}
 */
export function buildXlsxBytes(headers, rows, options = {}) {
  const sheetName = safeSheetName(options.sheetName || 'Sheet1')
  const header = (headers || []).map((h) => (h === null || h === undefined ? '' : h))

  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>'

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>'

  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    '</workbook>'

  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '</Relationships>'

  const sheet = buildSheetXml(header, rows || [], options.colWidths)

  return zipStore([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypes) },
    { name: '_rels/.rels', data: encoder.encode(rootRels) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRels) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheet) }
  ])
}

/**
 * 生成 xlsx 的 Blob。
 * @param {Array<string>} headers 表头
 * @param {Array<Array<any>>} rows 二维行数据
 * @param {{ sheetName?: string, colWidths?: number[] }} [options]
 * @returns {Blob}
 */
export function buildXlsxBlob(headers, rows, options = {}) {
  return new Blob([buildXlsxBytes(headers, rows, options)], { type: XLSX_MIME })
}

export default buildXlsxBlob
