<script lang="ts" setup>
import type { Ref } from 'vue'
import type { Editor as TinymceEditor } from 'tinymce'
import type { MentionItem } from './tinymce-plugin'

import { setupTinyPlugins } from './tinymce-plugin'

const emit = defineEmits<{ confirm: [template: string] }>()

const formFields = inject<Ref<Array<{ field: string; title: string }>>>('formFieldsObj')

const dialogVisible = ref(false)
const valueHtml = ref('')
const mentionList = computed<MentionItem[]>(() => [
  { id: 'startUser', name: '发起人' },
  { id: 'startUserDept', name: '发起人部门' },
  { id: 'processName', name: '流程名称' },
  { id: 'processNum', name: '流程编号' },
  { id: 'startTime', name: '发起时间' },
  { id: 'endTime', name: '结束时间' },
  { id: 'processStatus', name: '流程状态' },
  { id: 'printUser', name: '打印人' },
  { id: 'printTime', name: '打印时间' },
  ...(formFields?.value || []).map((item) => ({ id: item.field, name: `[表单]${item.title}` }))
]) // 提供给 @ 自动补全的字段（默认字段 + 表单字段）
const editorPlugins = 'link importcss table code preview lists' // 打印模板只需基础排版与表格
const editorToolbar =
  'undo redo | styles fontsize | bold italic underline | alignleft aligncenter alignright | link table | processrecord code preview'
const editorOptions = {
  menubar: false,
  setup: (editor: TinymceEditor) => setupTinyPlugins(editor, () => mentionList.value)
} // 注册流程记录按钮和 @ 自动补全

/** 打开模板编辑弹窗 */
async function open(template: string) {
  dialogVisible.value = true
  valueHtml.value = template
}

/** 确认模板 */
function handleConfirm() {
  emit('confirm', valueHtml.value)
  dialogVisible.value = false
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <el-dialog v-model="dialogVisible" title="自定义模板" fullscreen>
    <div class="mx-10px">
      <el-alert
        title="输入 @ 可选择插入流程表单选项和默认选项"
        type="info"
        show-icon
        :closable="false"
      />
    </div>
    <div class="m-10px">
      <Editor
        v-model="valueHtml"
        height="calc(100vh - 200px)"
        :options="editorOptions"
        :plugins="editorPlugins"
        :show-image-upload="false"
        :toolbar="editorToolbar"
      />
    </div>
    <div class="float-right mr-10px">
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button type="primary" @click="handleConfirm">确 定</el-button>
    </div>
  </el-dialog>
</template>
