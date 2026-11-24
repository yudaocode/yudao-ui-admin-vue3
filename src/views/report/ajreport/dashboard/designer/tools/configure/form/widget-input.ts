// TODO @AI：优化代码；
// TODO @AI：uncoss
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetInput = {
  code: 'widget-input',
  type: 'form',
  tabName: '表单',
  label: '输入框',
  icon: 'icondanhangshurukuang',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '输入框',
      },
      {
        type: 'el-input-text',
        label: '提示内容',
        name: 'placeholder',
        required: false,
        placeholder: '',
        value: '请输入内容',
      },
      {
        type: 'el-input-text',
        label: '默认值',
        name: 'defaultValue',
        required: false,
        placeholder: '',
        value: '',
      },
      {
        type: 'el-input-number',
        label: '字体大小',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: 16,
      },
      {
        type: 'vue-color',
        label: '字体颜色',
        name: 'select_color',
        required: false,
        placeholder: '',
        value: '#FAD400',
      },
      {
        type: 'vue-color',
        label: '字体背景',
        name: 'select_background',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.5)',
      },
      // 触发事件固定为 change（输入后回车或失去焦点触发），不再提供选项
      // 组件联动：与下拉框一致，输入后向目标组件发送 {value: 输入内容}，目标按参数映射重新取数
      [
        {
          name: '组件联动',
          list: [
            {
              type: 'componentLinkage',
              label: '',
              name: 'componentLinkage',
              required: false,
              value: [],
            },
          ],
        },
      ],
    ],
    position: [
      {
        type: 'el-input-number',
        label: '左边距',
        name: 'left',
        required: false,
        placeholder: '',
        value: 0,
      },
      {
        type: 'el-input-number',
        label: '上边距',
        name: 'top',
        required: false,
        placeholder: '',
        value: 0,
      },
      {
        type: 'el-input-number',
        label: '宽度',
        name: 'width',
        required: false,
        placeholder: '该容器在1920px大屏中的宽度',
        value: 200,
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 40,
      },
    ],
  }
} satisfies WidgetTool
