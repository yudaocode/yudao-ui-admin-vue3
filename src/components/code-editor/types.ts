/**
 * 编辑器模式（CodeMirror 5 的 mode / MIME）：其中 JAVA、SQL、TS、XML 供代码生成预览按文件类型着色。
 * 未加载的模式按纯文本显示
 */
export enum MODE {
  HTML = 'htmlmixed', // HTML
  JAVA = 'text/x-java', // Java
  JS = 'javascript', // JavaScript
  JSON = 'application/json', // JSON
  SQL = 'text/x-sql', // SQL
  TS = 'text/typescript', // TypeScript
  XML = 'application/xml' // XML
}

/** CodeEditor 的属性 */
export interface CodeEditorProps {
  mode?: string
  value?: string // 编辑的文本；JSON 模式也是文本，调用方校验通过后再解析成对象、数组
  readonly?: boolean
  bordered?: boolean
  autoFormat?: boolean // JSON 模式下格式化外部传入的值；只调整空白，会改变内容（如大整数）时保留原文
}

/** JSON 模式的校验结果 */
export interface CodeEditorValidation {
  valid: boolean
  message?: string // JSON.parse 的实际错误信息
}
