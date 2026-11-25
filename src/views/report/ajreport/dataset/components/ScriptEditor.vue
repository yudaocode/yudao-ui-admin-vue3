<template>
  <!--
    SQL、脚本编辑器（Monaco）。只引入编辑器核心、基础语言高亮（sql / javascript / java）和一个基础 editor worker，
    不含 TypeScript、JSON、CSS、HTML 的语言服务 worker。使用方通过 defineAsyncComponent 异步加载本组件，
    Monaco 及其样式随这个懒加载 chunk 进来，不进列表页的同步依赖。
  -->
  <!-- Esc 用来关闭编辑器内的补全提示，不能冒泡到外层弹窗，否则会关掉弹窗并丢失未保存的内容 -->
  <div
    class="relative w-full border border-solid border-[var(--el-border-color)] rounded-4px"
    :style="{ height: editorHeight }"
    @keydown.esc.stop
  >
    <div ref="containerRef" class="w-full h-full"></div>
    <div
      v-if="!currentValue && placeholder"
      class="absolute top-0 left-64px text-13px leading-19px text-[var(--el-text-color-placeholder)] pointer-events-none"
    >
      {{ placeholder }}
    </div>
  </div>
</template>
<script lang="ts" setup>
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
// 编辑器核心功能贡献（补全、查找、剪贴板、括号匹配等）；不含任何语言服务
import 'monaco-editor/esm/vs/editor/editor.all.js'
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import { useAppStore } from '@/store/modules/app'
import {
  bindSqlParamHints,
  MonacoLike,
  registerSqlCompletion,
  SqlParamHint
} from '../../utils/sqlCompletion'

defineOptions({ name: 'ReportAjScriptEditor' })

// 只配基础的 editor worker；宿主其他地方已经配置过 MonacoEnvironment 时不覆盖
if (!self.MonacoEnvironment) {
  self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
}

const props = withDefaults(
  defineProps<{
    modelValue?: string
    language?: 'sql' | 'javascript' | 'java' | 'json'
    readonly?: boolean
    rows?: number
    height?: string // 优先于 rows
    placeholder?: string
    paramHints?: SqlParamHint[] // SQL 参数补全：当前表单的参数和登录用户变量，补全时现取
  }>(),
  {
    modelValue: '',
    language: 'sql',
    readonly: false,
    rows: 12,
    height: '',
    placeholder: '',
    paramHints: () => []
  }
)
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const appStore = useAppStore()
const containerRef = ref<HTMLElement>()
const currentValue = ref(props.modelValue)
const editorHeight = computed(() => props.height || `${props.rows * 20}px`)

let editor: monaco.editor.IStandaloneCodeEditor | undefined
let sqlCompletion: { dispose(): void } | undefined
let unbindParamHints: (() => void) | undefined
let applyingExternalValue = false // 外部赋值时不回写 update:modelValue

/** 页面语言到 Monaco 语言 id：JSON 只用纯文本；Groovy 用 java 高亮 */
const getMonacoLanguage = () => (props.language === 'json' ? 'plaintext' : props.language)
const getTheme = () => (appStore.getIsDark ? 'vs-dark' : 'vs')

/** SQL 语言时接上关键字、参数补全，其他语言释放；参数按本编辑器的 model 登记，补全时读取最新的 paramHints */
const syncSqlCompletion = () => {
  if (props.language === 'sql') {
    if (!sqlCompletion) {
      sqlCompletion = registerSqlCompletion(monaco as unknown as MonacoLike)
    }
    const model = editor?.getModel()
    if (model && !unbindParamHints) {
      unbindParamHints = bindSqlParamHints(model.uri.toString(), () => props.paramHints)
    }
  } else {
    unbindParamHints?.()
    unbindParamHints = undefined
    sqlCompletion?.dispose()
    sqlCompletion = undefined
  }
}

onMounted(() => {
  if (!containerRef.value) return
  editor = monaco.editor.create(containerRef.value, {
    value: props.modelValue,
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
    if (applyingExternalValue) return
    const value = editor!.getValue()
    currentValue.value = value
    emit('update:modelValue', value)
  })
  syncSqlCompletion()
})

watch(
  () => props.modelValue,
  (value) => {
    currentValue.value = value
    if (!editor || editor.getValue() === value) return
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
  () => props.language,
  () => {
    const model = editor?.getModel()
    if (model) monaco.editor.setModelLanguage(model, getMonacoLanguage())
    syncSqlCompletion()
  }
)

// 跟随宿主亮/暗主题（Monaco 的主题是全局的）
watch(
  () => appStore.getIsDark,
  () => monaco.editor.setTheme(getTheme())
)

onBeforeUnmount(() => {
  unbindParamHints?.()
  unbindParamHints = undefined
  sqlCompletion?.dispose()
  sqlCompletion = undefined
  const model = editor?.getModel()
  editor?.dispose()
  model?.dispose()
  editor = undefined
})
//  恢复 Element Plus 进度条动画的全局 @keyframes progress 不能用 unocss 表达，保留在非 scoped 样式块。页面视觉效果仍待 agy + codex 在浏览器里复测
</script>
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
