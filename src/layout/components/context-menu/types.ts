/** command 调用时传入当前菜单项；不需要参数的处理函数同样可用 */
export interface ContextMenuSchema {
  disabled?: boolean
  divided?: boolean
  icon?: string
  label: string
  command?: (item: ContextMenuSchema) => void
}

/** 兼容旧版小写类型名 */
export type contextMenuSchema = ContextMenuSchema
