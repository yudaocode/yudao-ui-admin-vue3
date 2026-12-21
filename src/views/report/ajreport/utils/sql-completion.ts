/**
 * SQL 关键字补全，移植自 AJ 源 report-ui/src/views/resultset/components/util/sql-completion.js；
 * 另加数据集参数补全（源没有）：输入 $ 或 ${ 时提示当前表单的参数和登录用户变量，插入后端支持的 ${参数名}。
 *
 * 这里不直接 import 'monaco-editor'，而是由调用方把 monaco 命名空间传进来，只依赖下面几个最小结构类型。接入 Monaco 编辑器时：
 *   const disposable = registerSqlCompletion(monaco)                      // 编辑器挂载时
 *   const unbind = bindSqlParamHints(model.uri.toString(), () => hints)  // 需要参数提示的编辑器
 *   unbind(); disposable.dispose()                                       // 编辑器卸载时
 */

const SQL_HINTS = [
  'SELECT',
  'INSERT',
  'DELETE',
  'UPDATE',
  'CREATE TABLE',
  'DROP TABLE',
  'ALTER TABLE',
  'CREATE VIEW',
  'DROP VIEW',
  'CREATE INDEX',
  'DROP INDEX',
  'CREATE PROCEDURE',
  'DROP PROCEDURE',
  'CREATE TRIGGER',
  'DROP TRIGGER',
  'CREATE SCHEMA',
  'DROP SCHEMA',
  'CREATE DOMAIN',
  'ALTER DOMAIN',
  'DROP DOMAIN',
  'GRANT',
  'DENY',
  'REVOKE',
  'COMMIT',
  'ROLLBACK',
  'SET TRANSACTION',
  'DECLARE',
  'EXPLAN',
  'OPEN',
  'FETCH',
  'CLOSE',
  'PREPARE',
  'EXECUTE',
  'DESCRIBE',
  'FROM',
  'ORDER BY'
]

/**
 * 参数提示的种类，对应后端 AjSqlTemplate 的规则：
 * value：普通参数，绑定为 ? 参数值，不改变语句结构；
 * fragment：类型为 sql 的参数，校验脚本返回的文本作为 SQL 片段拼入，只有脚本权限能配置；
 * login：登录用户变量，取数时由服务端写入，请求参数不能改写
 */
export type SqlParamHintKind = 'value' | 'fragment' | 'login'

/** 参数提示 */
export interface SqlParamHint {
  name: string
  kind: SqlParamHintKind
  description?: string // 参数描述，显示在补全项右侧
  usage?: string // 写法说明，显示在补全项的详情里；为空时按 kind 给出默认说明
}

const PARAM_KIND_DETAIL: Record<SqlParamHintKind, string> = {
  value: '值参数',
  fragment: 'SQL 片段 · 需脚本权限',
  login: '登录用户 · 服务端写入'
}

const PARAM_KIND_USAGE: Record<SqlParamHintKind, string> = {
  value: "按值绑定（?），不改变语句结构。字符串写 '${名}'，数字、in 列表写 ${名}",
  fragment:
    '参数类型为 sql 时，校验脚本返回的文本作为 SQL 片段拼入，只有脚本权限能配置；没有校验脚本时仍按值绑定。写在引号外：${名}',
  login:
    "取数时由服务端按当前登录用户写入；匿名分享时为 NULL，单独写 ${名}、'${名}'、in (${名}) 时比较不成立；与其他文字混写在引号里时为文本 null"
}

/** monaco 里用到的最小结构 */
export interface SqlCompletionTextModel {
  uri?: { toString(): string }
  getValue(): string
  getValueInRange(range: {
    startLineNumber: number
    startColumn: number
    endLineNumber: number
    endColumn: number
  }): string
}

export interface SqlCompletionRange {
  startLineNumber: number
  startColumn: number
  endLineNumber: number
  endColumn: number
}

export interface SqlCompletionItem {
  label: string | { label: string; detail?: string; description?: string }
  kind: number
  documentation: string
  insertText: string
  detail?: string
  filterText?: string
  sortText?: string
  range?: SqlCompletionRange
}

export interface SqlCompletionProvider {
  triggerCharacters?: string[]
  provideCompletionItems(
    model: SqlCompletionTextModel,
    position: { lineNumber: number; column: number }
  ): { suggestions: SqlCompletionItem[] }
}

export interface MonacoLike {
  languages: {
    CompletionItemKind: {
      Keyword: number
      Text: number
      Variable: number
      Constant: number
      Snippet: number
    }
    registerCompletionItemProvider(
      languageId: string,
      provider: SqlCompletionProvider
    ): { dispose(): void }
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 参数提示的来源，按编辑器 model 的 uri 登记；补全时现取，参数表格的增删改即时生效 */
const paramHintSources = new Map<string, () => SqlParamHint[]>()

/**
 * 给一个编辑器登记参数提示的来源
 *
 * @param modelUri 编辑器 model 的 uri
 * @param getHints 参数提示，补全时调用
 * @return 取消登记
 */
export const bindSqlParamHints = (modelUri: string, getHints: () => SqlParamHint[]) => {
  paramHintSources.set(modelUri, getHints)
  return () => {
    if (paramHintSources.get(modelUri) === getHints) {
      paramHintSources.delete(modelUri)
    }
  }
}

/** 参数名的字符：字母（含中文等各语言文字）、组合标记（如天城文的元音符号、分解写法的重音）、数字、_ . -；后端 ${} 里的参数名不限字符，这里只用于补全识别 */
const PARAM_NAME = /^[\p{L}\p{M}\p{N}_.-]+$/u

/** 参数提示去重：同名时登录用户变量优先（取数时服务端的值覆盖同名参数），其余保留第一个 */
const dedupeParamHints = (hints: SqlParamHint[]) => {
  const map = new Map<string, SqlParamHint>()
  for (const hint of hints) {
    const name = hint.name?.trim()
    if (!name || !PARAM_NAME.test(name)) {
      continue
    }
    const exists = map.get(name)
    if (!exists || (hint.kind === 'login' && exists.kind !== 'login')) {
      map.set(name, { ...hint, name })
    }
  }
  return Array.from(map.values())
}

/**
 * 构建参数补全项：插入 ${参数名}；range 为空时用 Monaco 默认的单词范围
 */
export const buildParamSuggestions = (
  kinds: MonacoLike['languages']['CompletionItemKind'],
  hints: SqlParamHint[],
  range?: SqlCompletionRange
): SqlCompletionItem[] => {
  const kindOf: Record<SqlParamHintKind, number> = {
    value: kinds.Variable,
    fragment: kinds.Snippet,
    login: kinds.Constant
  }
  // 排序：登录用户变量在后，值参数、SQL 片段按表单顺序
  return dedupeParamHints(hints).map((hint, index) => {
    const text = '${' + hint.name + '}'
    return {
      label: {
        label: text,
        detail: ' ' + PARAM_KIND_DETAIL[hint.kind],
        description: hint.description
      },
      kind: kindOf[hint.kind],
      detail: PARAM_KIND_DETAIL[hint.kind],
      documentation: hint.usage || PARAM_KIND_USAGE[hint.kind],
      insertText: text,
      filterText: text,
      sortText: (hint.kind === 'login' ? '1' : '0') + String(index).padStart(4, '0'),
      range
    }
  })
}

/** 光标前的参数输入：$ 或 ${ 开头、后面是参数名的字符（如 ${订） */
const PARAM_PREFIX = /\$\{?[\p{L}\p{M}\p{N}_.-]*$/u

/** 创建补全提供器；getExtraHints 可返回额外的补全词（如表名、字段名） */
export const createSqlCompleter = (
  kinds: MonacoLike['languages']['CompletionItemKind'],
  getExtraHints: (model: SqlCompletionTextModel) => string[] = () => []
): SqlCompletionProvider => {
  const createSuggestions = (model: SqlCompletionTextModel, textUntilPosition: string) => {
    const text = model.getValue()
    const normalized = textUntilPosition.replace(/[*[\]@$()]/g, '').replace(/(\s+|\.)/g, ' ')
    const arr = normalized.split(/[\s;]/)
    const activeStr = arr[arr.length - 1]
    const len = activeStr.length
    const activeRegExp = escapeRegExp(activeStr)
    const match = text.match(new RegExp('([^\\w]|^)' + activeRegExp + '\\w*', 'gim'))
    const textHints = !match
      ? []
      : match.map((ele) => {
          const search = ele.search(new RegExp(activeRegExp, 'gim'))
          return ele.substring(search)
        })
    const mergeHints = Array.from(new Set([...SQL_HINTS, ...textHints, ...getExtraHints(model)]))
      .sort()
      .filter((ele) => {
        // 与源一致：唯一匹配项就是当前输入本身，或单字符词，不再提示
        if ((match && match.length === 1 && ele === activeStr) || ele.length === 1) {
          return false
        }
        return !!activeStr.match(new RegExp(escapeRegExp(ele.substring(0, len)), 'gim'))
      })
    return mergeHints.map((ele) => ({
      label: ele,
      kind: SQL_HINTS.includes(ele) ? kinds.Keyword : kinds.Text,
      documentation: ele,
      insertText: ele
    }))
  }
  return {
    triggerCharacters: ['$', '{'],
    provideCompletionItems(model, position) {
      const textUntilPosition = model.getValueInRange({
        startLineNumber: position.lineNumber,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column
      })
      const getParamHints = model.uri ? paramHintSources.get(model.uri.toString()) : undefined
      const paramHints = getParamHints ? getParamHints() : []
      // 1. 正在输入参数（$ 或 ${ 开头）：只提示参数，替换已输入的部分；自动补出的右括号一并替换
      const paramPrefix = PARAM_PREFIX.exec(textUntilPosition)
      if (paramPrefix) {
        const nextChar = model.getValueInRange({
          startLineNumber: position.lineNumber,
          startColumn: position.column,
          endLineNumber: position.lineNumber,
          endColumn: position.column + 1
        })
        const range = {
          startLineNumber: position.lineNumber,
          startColumn: position.column - paramPrefix[0].length,
          endLineNumber: position.lineNumber,
          endColumn: position.column + (nextChar === '}' ? 1 : 0)
        }
        return {
          suggestions: buildParamSuggestions(kinds, paramHints, range)
        }
      }
      // 2. 其他位置：同源的关键字、文本提示，加上参数
      return {
        suggestions: [
          ...createSuggestions(model, textUntilPosition),
          ...buildParamSuggestions(kinds, paramHints)
        ]
      }
    }
  }
}

// Monaco 的补全提供器是全局注册的，同一个页面只注册一次，按引用计数在最后一个编辑器卸载时 dispose
let registered: { dispose(): void } | null = null
let refCount = 0

/** 给 Monaco 的 sql 语言注册补全；返回的 disposable 在编辑器卸载时调用 */
export const registerSqlCompletion = (monaco: MonacoLike): { dispose(): void } => {
  if (!registered) {
    registered = monaco.languages.registerCompletionItemProvider(
      'sql',
      createSqlCompleter(monaco.languages.CompletionItemKind)
    )
  }
  refCount++
  let disposed = false
  return {
    dispose() {
      if (disposed) {
        return
      }
      disposed = true
      refCount--
      if (refCount <= 0 && registered) {
        registered.dispose()
        registered = null
        refCount = 0
      }
    }
  }
}
