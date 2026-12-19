import { defineAsyncComponent } from 'vue'

/**
 * AJ 报表专用的代码编辑器（Monaco）：编辑器渲染时才加载 Monaco 和 worker，调用方按普通组件导入。
 * 单独成目录：数据集、大屏从这里导入，不经 components/index.ts 连带打包 ReportCard、ViewScopeFormItems 等组件
 */
export const AjMonacoEditor = defineAsyncComponent(() => import('../monaco-editor.vue'))
