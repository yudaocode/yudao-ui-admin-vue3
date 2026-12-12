export interface MarkdownViewProps {
  content: string // Markdown 原文
  html?: boolean // 是否解析内嵌 HTML（同 markdown-it，渲染结果仍经 DOMPurify 净化）
  linkify?: boolean // 是否把网址文本识别为链接（同 markdown-it）
  breaks?: boolean // 是否把单个换行渲染为 <br>（同 markdown-it）
}
