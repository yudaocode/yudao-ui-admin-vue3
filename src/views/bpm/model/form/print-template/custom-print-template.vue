<script lang="ts" setup>
import type { IDomEditor } from '@wangeditor-next/editor'

import { Editor, Toolbar } from '@wangeditor-next/editor-for-vue'

import { setupWangEditorPlugin } from '@/views/bpm/model/form/print-template'

import MentionModal from './mention-modal.vue'

const emit = defineEmits<{ confirm: [template: string] }>()

// wangEditor 插件注册（流程记录、@mention）：需在创建编辑器之前完成
setupWangEditorPlugin()

const dialogVisible = ref(false)
const isShowModal = ref(false) // 是否展示 @mention 选择框
const editorRef = shallowRef<IDomEditor>()
const editorId = ref('wangEditor-1')
const toolbarConfig = {
  excludeKeys: ['group-video'],
  insertKeys: {
    index: 31,
    keys: ['ProcessRecordMenu']
  }
}
const editorConfig = {
  placeholder: '请输入内容...',
  EXTEND_CONF: {
    mentionConfig: {
      showModal,
      hideModal
    }
  }
}
const valueHtml = ref()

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

/** 展示 @mention 选择框 */
function showModal() {
  isShowModal.value = true
}

/** 隐藏 @mention 选择框 */
function hideModal() {
  isShowModal.value = false
}

/** 插入 @mention 节点 */
function insertMention(id: any, name: any) {
  const mentionNode = {
    type: 'mention',
    value: name,
    info: { id },
    children: [{ text: '' }]
  }
  const editor = editorRef.value
  if (editor) {
    editor.restoreSelection()
    editor.deleteBackward('character')
    editor.insertNode(mentionNode)
    editor.move(1)
  }
}

/** 编辑器创建完成 */
function handleCreated(editor: IDomEditor) {
  editorRef.value = editor
}

/** 卸载 */
onBeforeUnmount(() => {
  const editor = editorRef.value
  if (editor == null) {
    return
  }
  editor.destroy()
})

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
    <div class="m-10px border border-[#ccc] border-solid">
      <Toolbar
        class="border-b border-b-[#ccc] border-b-solid"
        :editor="editorRef"
        :editorId="editorId"
        :defaultConfig="toolbarConfig"
      />
      <Editor
        class="h-500px overflow-y-hidden"
        v-model="valueHtml"
        :defaultConfig="editorConfig"
        :editorId="editorId"
        @on-created="handleCreated"
      />
      <MentionModal
        v-if="isShowModal"
        @hide-mention-modal="hideModal"
        @insert-mention="insertMention"
      />
    </div>
    <div class="float-right mr-10px">
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button type="primary" @click="handleConfirm">确 定</el-button>
    </div>
  </el-dialog>
</template>

<style src="@wangeditor-next/editor/dist/css/style.css"></style>
