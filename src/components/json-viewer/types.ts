/** JsonViewer 的属性 */
export interface JsonViewerProps {
  value: any // 要展示的数据；字符串按 JSON 文本解析（超过 15 位的数字保留原文），不是 JSON 时原样展示，同 Vben
  expandDepth?: number // 默认展开的层数，根节点为第 0 层
  expanded?: boolean // 是否默认展开全部，优先于 expandDepth
  copyable?: boolean // 是否显示复制按钮
  boxed?: boolean // 是否显示边框
}
