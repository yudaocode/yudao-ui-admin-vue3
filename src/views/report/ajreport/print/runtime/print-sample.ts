/**
 * 打印模板的样例数据：设计器用它列出可绑定字段，管理预览用它直接渲染；样例由用户粘贴，只在页面内存，不保存、不发后端。
 * 单份传对象，批量传对象数组；普通字段绑 `a.b`（路径落在数组上时取首行），表格绑数组字段，表格列绑行内字段
 */

export type PrintSampleData = Record<string, any> | Record<string, any>[]

const isPlainObject = (value: unknown): value is Record<string, any> =>
  Object.prototype.toString.call(value) === '[object Object]'

/**
 * 解析样例 JSON：只接受对象，或由对象组成的非空数组
 *
 * @throws Error 带可读原因，调用方直接提示
 */
export const parsePrintSample = (text: string): PrintSampleData => {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (error: any) {
    throw new Error(`样例不是合法的 JSON：${error?.message || String(error)}`)
  }
  if (isPlainObject(value)) {
    return value
  }
  if (Array.isArray(value)) {
    if (!value.length) {
      throw new Error('样例数组不能为空：批量打印时每个对象一份')
    }
    const index = value.findIndex((item) => !isPlainObject(item))
    if (index >= 0) {
      throw new Error(`样例数组第 ${index + 1} 项不是对象：批量打印时每项都必须是对象`)
    }
    return value as Record<string, any>[]
  }
  throw new Error('样例必须是对象（单份）或对象数组（批量）')
}

/** 逐份遍历样例：嵌套对象展开为点分路径，其余值（含数组）按路径回调 */
const walkSample = (
  sample: PrintSampleData | undefined,
  onValue: (path: string, value: any) => void
) => {
  const visit = (record: Record<string, any>, prefix: string) => {
    for (const [key, value] of Object.entries(record)) {
      if (!key || key.includes('.')) {
        continue // 含点的键无法用点分路径绑定
      }
      const path = prefix ? `${prefix}.${key}` : key
      if (isPlainObject(value)) {
        visit(value, path)
      } else {
        onValue(path, value)
      }
    }
  }
  for (const record of Array.isArray(sample) ? sample : sample ? [sample] : []) {
    if (isPlainObject(record)) {
      visit(record, '')
    }
  }
}

/** 收集可绑定字段：批量合并各份；数组视为表格（空数组也列出），列为行内普通字段的并集 */
export const collectPrintSampleFields = (sample: PrintSampleData | undefined) => {
  const fields = new Set<string>()
  // 用 Map 收集，constructor、toString 这类合法键不会取到原型上的属性
  const tableMap = new Map<string, Set<string>>()
  walkSample(sample, (path, value) => {
    if (!Array.isArray(value)) {
      fields.add(path)
      return
    }
    const columns = tableMap.get(path) || new Set<string>()
    for (const row of value) {
      if (!isPlainObject(row)) {
        continue
      }
      for (const [column, cell] of Object.entries(row)) {
        if (column && !column.includes('.') && !isPlainObject(cell) && !Array.isArray(cell)) {
          columns.add(column)
        }
      }
    }
    tableMap.set(path, columns)
  })
  // 无原型对象：按路径查列时不会命中原型属性
  const tables: Record<string, string[]> = Object.create(null)
  tableMap.forEach((columns, path) => (tables[path] = [...columns]))
  return {
    fields: [...fields].map((value) => ({ label: value, value })),
    tables
  }
}

/** 样例摘要：份数与各明细表行数，供预览侧栏显示 */
export const summarizePrintSample = (sample: PrintSampleData | undefined) => {
  if (!sample) {
    return ''
  }
  const records = Array.isArray(sample) ? sample : [sample]
  // 无原型字典：按 Object.keys 顺序列出明细路径，原型同名键不会误命中
  const tables: Record<string, true> = Object.create(null)
  walkSample(sample, (path, value) => {
    if (Array.isArray(value)) {
      tables[path] = true
    }
  })
  const detail = Object.keys(tables)
    .map((path) => {
      const keys = path.split('.')
      // 逐份按自有属性取值，累加数组行数
      const rows = records.reduce((total, record) => {
        const value = keys.reduce(
          (current: any, key) =>
            current != null && Object.prototype.hasOwnProperty.call(current, key)
              ? current[key]
              : undefined,
          record
        )
        return total + (Array.isArray(value) ? value.length : 0)
      }, 0)
      return `${path} ${rows} 行`
    })
    .join('，')
  return `${records.length} 份${detail ? `；${detail}` : ''}`
}
