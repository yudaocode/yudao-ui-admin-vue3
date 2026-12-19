import type { ExcelImportSummary } from './types'

/** 拼接导入失败原因，每条另起一行；传入 limit 时最多展示 limit 条，其余以「...」省略 */
export function formatExcelImportFailures(failureNames: Record<string, string>, limit?: number) {
  const keys = Object.keys(failureNames)
  const shownKeys = limit ? keys.slice(0, limit) : keys
  const text = shownKeys.map((key) => `\n< ${key}: ${failureNames[key]} >`).join('')
  return shownKeys.length < keys.length ? text + ' ...' : text
}

/** 拼接标准导入结果：上传成功、更新成功、更新失败的数量各占一行，后接明细 */
export function formatExcelImportSummary(summary: ExcelImportSummary, failureLimit?: number) {
  const { createNames, updateNames, failureNames } = summary
  let text = '上传成功数量：' + createNames.length + ';'
  text += createNames.map((name) => `< ${name} >`).join('')
  text += '\n更新成功数量：' + updateNames.length + ';'
  text += updateNames.map((name) => `< ${name} >`).join('')
  text += '\n更新失败数量：' + Object.keys(failureNames).length + ';'
  text += formatExcelImportFailures(failureNames, failureLimit)
  return text
}
