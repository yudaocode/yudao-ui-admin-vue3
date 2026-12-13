<!-- SQL、脚本、JSON 编辑器：复用 AJ 报表专用的 AjMonacoEditor（Monaco），固定高度并加边框；SQL 模式另接关键字、参数补全 -->
<script lang="ts" setup>
import type * as Monaco from 'monaco-editor/esm/vs/editor/editor.api'
import type { CodeEditorValidation } from '@/components/code-editor'
import type { MonacoLike, SqlParamHint } from '../../utils/sql-completion'

import { AjMonacoEditor } from '../../components/aj-monaco-editor'
import { AJ_EDITOR_MODE } from '../../utils/constants'
import { bindSqlParamHints, registerSqlCompletion } from '../../utils/sql-completion'

defineOptions({ name: 'ReportAjScriptEditor' })

const props = withDefaults(
  defineProps<{
    height?: string
    mode?: string // 编辑器模式，取 AJ_EDITOR_MODE
    readonly?: boolean
    paramHints?: SqlParamHint[] // SQL 参数补全：当前表单的参数和登录用户变量，补全时现取
  }>(),
  {
    height: '240px',
    mode: AJ_EDITOR_MODE.SQL,
    readonly: false,
    paramHints: () => []
  }
)
const emit = defineEmits<{ validate: [result: CodeEditorValidation] }>()

const modelValue = defineModel<string>({ default: '' })

let monacoApi: MonacoLike | undefined
let modelUri: string | undefined
let sqlCompletion: { dispose(): void } | undefined
let unbindParamHints: (() => void) | undefined

/** SQL 模式时接上关键字、参数补全，其他模式释放；参数按本编辑器的 model 登记，补全时读取最新的 paramHints */
function syncSqlCompletion() {
  if (!monacoApi) return
  if (props.mode === AJ_EDITOR_MODE.SQL) {
    if (!sqlCompletion) {
      sqlCompletion = registerSqlCompletion(monacoApi)
    }
    if (modelUri && !unbindParamHints) {
      unbindParamHints = bindSqlParamHints(modelUri, () => props.paramHints)
    }
  } else {
    unbindParamHints?.()
    unbindParamHints = undefined
    sqlCompletion?.dispose()
    sqlCompletion = undefined
  }
}

/** 编辑器挂载后拿到 Monaco 命名空间和 model，接上 SQL 补全 */
function handleReady(editor: Monaco.editor.IStandaloneCodeEditor, monaco: typeof Monaco) {
  monacoApi = monaco as unknown as MonacoLike
  modelUri = editor.getModel()?.uri.toString()
  syncSqlCompletion()
}

watch(() => props.mode, syncSqlCompletion)

/** 卸载 */
onBeforeUnmount(() => {
  unbindParamHints?.()
  unbindParamHints = undefined
  sqlCompletion?.dispose()
  sqlCompletion = undefined
})
</script>

<template>
  <div class="w-full" :style="{ height }">
    <AjMonacoEditor
      v-model:value="modelValue"
      :mode="mode"
      :readonly="readonly"
      bordered
      @validate="emit('validate', $event)"
      @ready="handleReady"
    />
  </div>
</template>
