import type { SurveyOption } from '@/api/survey/types'

import { toPlainText } from '@/utils'

import { createSurveyOption } from '../../schema'
import { toRichText } from './question'

const PATH_SEPARATOR = '/'

/** 路径解析结果 */
export interface CascaderPathResult {
  count: number // 有效的路径数
  errors: string[] // 错误提示，带行号
  options: SurveyOption[] // 合并后的选项，有错误时不应使用
}

/** 同一层的选项 */
interface PathLevel {
  nodes: PathNode[] // 保留的选项，按展示顺序
  names: Map<string, PathNode> // 名称 → 选项，含尚未保留的原选项；同级重名时取第一个
}

/** 一个选项及其下级 */
interface PathNode {
  option: SurveyOption // 选项，下级以 children 为准
  children: PathLevel // 下级
}

/** 构建一层；keep 为 false 时原选项只用于沿用 Key，路径中出现后才保留 */
function createLevel(options: SurveyOption[] | undefined, keep: boolean): PathLevel {
  const level: PathLevel = { nodes: [], names: new Map() }
  for (const option of options ?? []) {
    const node: PathNode = { option, children: createLevel(option.children, keep) }
    const name = toPlainText(option.label)
    if (!level.names.has(name)) {
      level.names.set(name, node)
    }
    if (keep) {
      level.nodes.push(node)
    }
  }
  return level
}

/** 转为选项，没有下级时不带 children */
function toOptions(level: PathLevel): SurveyOption[] {
  return level.nodes.map(({ option: { children: _children, ...option }, children }) =>
    children.nodes.length > 0 ? { ...option, children: toOptions(children) } : option
  )
}

/**
 * 解析级联路径，每行一条，以斜杠分隔各级；相同的上级自动合并，同级同名的沿用原选项的 Key
 *
 * @param text 路径文本，空行忽略
 * @param previous 原选项
 * @param append 是否追加到原选项之后；否则只保留路径中出现的选项
 * @param maxDepth 最大层数
 */
export function parseCascaderPaths(
  text: string,
  previous: SurveyOption[] | undefined,
  append: boolean,
  maxDepth: number
): CascaderPathResult {
  const root = createLevel(previous, append)
  const errors: string[] = []
  const keptNodes = new Set<PathNode>() // 本次路径中出现过的选项
  let count = 0
  text.split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) {
      return
    }
    const names = line.split(PATH_SEPARATOR).map((name) => name.trim())
    if (names.some((name) => !name)) {
      errors.push(`第 ${index + 1} 行有空的层级，请检查多余的斜杠`)
      return
    }
    if (names.length > maxDepth) {
      errors.push(`第 ${index + 1} 行有 ${names.length} 级，最多支持 ${maxDepth} 级`)
      return
    }
    count++
    let level = root
    for (const name of names) {
      let node = level.names.get(name)
      if (!node) {
        node = { option: createSurveyOption(toRichText(name)), children: createLevel([], append) }
        level.names.set(name, node)
        level.nodes.push(node)
      } else if (!append && !keptNodes.has(node)) {
        level.nodes.push(node)
      }
      keptNodes.add(node)
      level = node.children
    }
  })
  return {
    count,
    errors,
    options: toOptions(root)
  }
}
