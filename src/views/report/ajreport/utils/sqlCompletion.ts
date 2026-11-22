// TODO @AI：这个能不能挪到 /Users/yunai/Java/yudao-agent-report-new/yudao-ui-admin-vue3/src/views/report/ajreport/utils；DONE：已从 dataset/utils 移到 ajreport/utils，ScriptEditor 改为从这里引入
/**
 * SQL 关键字补全，移植自 AJ 源 report-ui/src/views/resultset/components/util/sql-completion.js。
 *
 * 这里不直接 import 'monaco-editor'（宿主没有这个依赖），而是由调用方把 monaco 命名空间传进来，
 * 只依赖下面几个最小结构类型。接入 Monaco 编辑器时：
 *   const disposable = registerSqlCompletion(monaco)   // 编辑器挂载时
 *   disposable.dispose()                               // 编辑器卸载时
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

/** monaco 里用到的最小结构 */
export interface SqlCompletionTextModel {
  getValue(): string
  getValueInRange(range: {
    startLineNumber: number
    startColumn: number
    endLineNumber: number
    endColumn: number
  }): string
}

export interface SqlCompletionItem {
  label: string
  kind: number
  documentation: string
  insertText: string
}

export interface SqlCompletionProvider {
  provideCompletionItems(
    model: SqlCompletionTextModel,
    position: { lineNumber: number; column: number }
  ): { suggestions: SqlCompletionItem[] }
}

export interface MonacoLike {
  languages: {
    CompletionItemKind: { Keyword: number; Text: number }
    registerCompletionItemProvider(
      languageId: string,
      provider: SqlCompletionProvider
    ): { dispose(): void }
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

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
        if ((match && match.length === 1 && ele === activeStr) || ele.length === 1) return false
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
    provideCompletionItems(model, position) {
      const textUntilPosition = model.getValueInRange({
        startLineNumber: position.lineNumber,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column
      })
      return { suggestions: createSuggestions(model, textUntilPosition) }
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
      if (disposed) return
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
