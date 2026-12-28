<!-- AJ 报表专用的代码编辑器（Monaco）：只引入编辑器核心、sql / javascript / java 基础高亮和一个 editor worker，经 aj-monaco-editor 异步加载 -->
<script lang="ts" setup>
import type { CodeEditorProps, CodeEditorValidation } from '@/components/code-editor'

import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
// 编辑器核心功能贡献（补全、查找、剪贴板、括号匹配等）；不含任何语言服务
import 'monaco-editor/esm/vs/editor/editor.all.js'
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

import { useAppStore } from '@/store/modules/app'

import { AJ_EDITOR_MODE } from '@/views/report/ajreport/utils'

defineOptions({ name: 'ReportAjMonacoEditor' })

// 只配基础的 editor worker；宿主其他地方已经配置过 MonacoEnvironment 时不覆盖
if (!self.MonacoEnvironment) {
  self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
}

const props = withDefaults(defineProps<Omit<CodeEditorProps, 'autoFormat'>>(), {
  mode: AJ_EDITOR_MODE.JSON,
  value: '',
  readonly: false,
  bordered: false
})
const emit = defineEmits<{
  'update:value': [value: string]
  change: [value: string]
  validate: [result: CodeEditorValidation]
  ready: [editor: monaco.editor.IStandaloneCodeEditor, monacoApi: typeof monaco]
}>()

const MARKER_OWNER = 'aj-monaco-editor-json' // JSON 错误标记的归属，只清除本组件设置的标记

const appStore = useAppStore()
const containerRef = ref<HTMLElement>()

let editor: monaco.editor.IStandaloneCodeEditor | undefined
let applyingExternalValue = false // 外部赋值时不回写 update:value
let lastValidation: CodeEditorValidation | undefined // 上次通知的校验结果，结果不变时不重复通知

/** 编辑器模式到 Monaco 语言 id：JSON 没有引入语言服务，借用 javascript 的语法高亮 */
function getMonacoLanguage() {
  return props.mode === AJ_EDITOR_MODE.JSON ? AJ_EDITOR_MODE.JAVASCRIPT : props.mode
}

/** 按明暗主题取 Monaco 主题 */
function getTheme() {
  return appStore.getIsDark ? 'vs-dark' : 'vs'
}

/** 从 JSON.parse 的错误信息里取出错位置（Chrome 带 position，Firefox 带 line / column），取不到时标在末尾 */
function getErrorPosition(model: monaco.editor.ITextModel, text: string, errorMessage: string) {
  const lineColumn = /line (\d+) column (\d+)/.exec(errorMessage)
  if (lineColumn) {
    return {
      lineNumber: Number(lineColumn[1]),
      column: Number(lineColumn[2])
    }
  }
  const position = /position (\d+)/.exec(errorMessage)
  return model.getPositionAt(position ? Number(position[1]) : text.length)
}

/** json 模式：校验当前文本，在编辑器中标出错误位置，校验结果有变化时通知调用方；其他模式清除标记 */
function validateJson() {
  const model = editor?.getModel()
  if (!model) {
    return
  }
  if (props.mode !== AJ_EDITOR_MODE.JSON) {
    monaco.editor.setModelMarkers(model, MARKER_OWNER, [])
    lastValidation = undefined
    return
  }
  const text = model.getValue()
  let result: CodeEditorValidation = { valid: true }
  const markers: monaco.editor.IMarkerData[] = []
  if (!text.trim()) {
    result = { valid: false, message: 'JSON 内容不能为空' }
  } else {
    try {
      JSON.parse(text)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      result = { valid: false, message }
      const { lineNumber, column } = getErrorPosition(model, text, message)
      markers.push({
        severity: monaco.MarkerSeverity.Error,
        message,
        startLineNumber: lineNumber,
        startColumn: column,
        endLineNumber: lineNumber,
        endColumn: column + 1
      })
    }
  }
  monaco.editor.setModelMarkers(model, MARKER_OWNER, markers)
  if (lastValidation?.valid !== result.valid || lastValidation?.message !== result.message) {
    lastValidation = result
    emit('validate', result)
  }
}

watch(
  () => props.value,
  (value) => {
    if (!editor || editor.getValue() === value) {
      return
    }
    applyingExternalValue = true
    try {
      editor.setValue(value)
    } finally {
      applyingExternalValue = false
    }
  }
)

watch(
  () => props.readonly,
  (readOnly) => editor?.updateOptions({ readOnly })
)

watch(
  () => props.mode,
  () => {
    const model = editor?.getModel()
    if (model) {
      monaco.editor.setModelLanguage(model, getMonacoLanguage())
    }
    validateJson()
  }
)

/** 跟随宿主亮/暗主题（Monaco 的主题是全局的） */
watch(
  () => appStore.getIsDark,
  () => monaco.editor.setTheme(getTheme())
)

/** 初始化 */
onMounted(() => {
  if (!containerRef.value) {
    return
  }
  editor = monaco.editor.create(containerRef.value, {
    value: props.value,
    language: getMonacoLanguage(),
    theme: getTheme(),
    readOnly: props.readonly,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    fontSize: 13,
    lineNumbers: 'on'
  })
  editor.onDidChangeModelContent(() => {
    validateJson()
    if (applyingExternalValue) {
      return
    }
    const value = editor!.getValue()
    emit('update:value', value)
    emit('change', value)
  })
  validateJson()
  emit('ready', editor, monaco)
})

/** 卸载 */
onBeforeUnmount(() => {
  const model = editor?.getModel()
  editor?.dispose()
  model?.dispose()
  editor = undefined
})
</script>

<template>
  <!-- Esc 用来关闭编辑器内的补全提示，不能冒泡到外层弹窗，否则会关掉弹窗并丢失未保存的内容 -->
  <div
    class="relative w-full h-full"
    :class="{ 'border border-solid border-[var(--el-border-color)] rounded-4px': bordered }"
    @keydown.esc.stop
  >
    <div ref="containerRef" class="w-full h-full"></div>
  </div>
</template>

<style lang="scss">
/*
 * Monaco 自带的样式里有一个全局的 @keyframes progress（进度条动画，编辑器里用不到），
 * 会覆盖 Element Plus el-progress 条纹动画同名的 keyframes。这里在 Monaco 样式之后恢复 Element Plus 的定义。
 * keyframes 不能写在 scoped 里（会被改名），所以单独一个非 scoped 块。
 */
@keyframes progress {
  0% {
    background-position: 0 0;
  }

  100% {
    background-position: 32px 0;
  }
}
</style>
