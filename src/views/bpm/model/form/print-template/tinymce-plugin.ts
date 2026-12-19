import type { Editor } from 'tinymce'

import { escapeHtml } from '@/utils'

/** 可通过 @ 插入的打印字段 */
export interface MentionItem {
  id: string // 字段标识，打印时据此取值
  name: string // 字段名称
}

/**
 * 在 TinyMCE 的 setup 回调中注册打印模板的自定义功能：
 * - processrecord 按钮：插入流程记录占位元素
 * - @ 自动补全：插入 mention 占位元素
 *
 * 占位元素沿用 data-w-e-type 标记，与历史模板及 process-print.vue 的解析保持兼容
 */
export function setupTinyPlugins(editor: Editor, getMentionList: () => MentionItem[]) {
  // 占位元素（含历史模板中 wangEditor 的 void 节点）整体不可编辑，避免在占位内输入的内容在打印替换时丢失
  editor.on('PreInit', () => {
    editor.parser.addAttributeFilter('data-w-e-type', (nodes) => {
      nodes.forEach((node) => node.attr('contenteditable', 'false'))
    })
  })

  // 按钮：流程记录。占位仅用于编辑时展示，打印时由 process-print.vue 替换为实际流程记录
  editor.ui.registry.addButton('processrecord', {
    text: '流程记录',
    tooltip: '插入流程记录占位',
    onAction: () => {
      editor.insertContent(
        [
          '<div data-w-e-type="process-record" data-w-e-is-void contenteditable="false">',
          '<table class="process-record-table" style="width: 100%; border-collapse: collapse; border: 1px solid;">',
          '<tr><td style="width: 100%; border: 1px solid; text-align: center;" colspan="2">流程记录</td></tr>',
          '<tr>',
          '<td style="width: 25%; border: 1px solid;">节点</td>',
          '<td style="width: 75%; border: 1px solid;">操作</td>',
          '</tr>',
          '</table>',
          '</div>'
        ].join('')
      )
    }
  })

  // @ 自动补全
  editor.ui.registry.addAutocompleter('bpmMention', {
    trigger: '@',
    minChars: 0,
    columns: 1,
    matches: () => true, // 默认仅在词首触发，中文紧跟文字（如“打印人：@”）时也需要触发
    fetch: (pattern: string) => {
      const keyword = (pattern || '').toLowerCase().trim()
      const data = getMentionList()
        .filter((item) => item.name.toLowerCase().includes(keyword))
        .map((item) => ({ value: item.id, text: item.name }))
      return Promise.resolve(data)
    },
    onAction: (autocompleteApi, rng, value) => {
      const item = getMentionList().find((mention) => mention.id === value)
      const name = item ? item.name : value
      const info = encodeURIComponent(JSON.stringify({ id: value }))
      editor.selection.setRng(rng)
      editor.insertContent(
        `<span data-w-e-type="mention" data-info="${info}">@${escapeHtml(name)}</span>`
      )
      autocompleteApi.hide()
    }
  })
}
