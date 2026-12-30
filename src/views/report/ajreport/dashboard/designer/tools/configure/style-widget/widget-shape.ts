/**
 * 基础图形 json（上游 I4LRQA）：矩形、圆形、直线、箭头；实线、虚线、点线；填充色、线条色可配置（见 widget-shape.vue）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

export const widgetShape = {
  code: 'widget-shape',
  type: 'border',
  tabName: '样式组件',
  label: '基础图形',
  icon: 'icontupian1',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '基础图形'
      },
      {
        type: 'el-select',
        label: '图形',
        name: 'shapeType',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'rect', name: '矩形' },
          { code: 'circle', name: '圆形' },
          { code: 'line', name: '直线' },
          { code: 'arrow', name: '箭头' }
        ],
        value: 'rect'
      },
      {
        type: 'el-select',
        label: '线型',
        name: 'lineStyle',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'solid', name: '实线' },
          { code: 'dashed', name: '虚线' },
          { code: 'dotted', name: '点线' }
        ],
        value: 'solid'
      },
      {
        type: 'vue-color',
        label: '线条颜色',
        name: 'strokeColor',
        required: false,
        placeholder: '',
        value: '#00BAFF'
      },
      {
        type: 'el-input-number',
        label: '线宽',
        name: 'strokeWidth',
        required: false,
        placeholder: '',
        value: 2
      },
      // 矩形、圆形的填充；默认透明，只显示边框。直线、箭头没有填充
      {
        type: 'vue-color',
        label: '填充颜色',
        name: 'fillColor',
        required: false,
        placeholder: '',
        value: 'rgba(0, 186, 255, 0)'
      },
      {
        type: 'el-input-number',
        label: '圆角(矩形)',
        name: 'borderRadius',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-switch',
        label: '双向箭头',
        name: 'arrowBoth',
        required: false,
        placeholder: '',
        value: false
      },
      // 直线、箭头默认水平向右，按角度顺时针旋转（如 90 向下）；矩形、圆形同样可旋转
      {
        type: 'el-input-number',
        label: '角度',
        name: 'rotate',
        required: false,
        placeholder: '',
        value: 0
      }
    ],
    // 数据
    data: [],
    // 坐标
    position: [
      {
        type: 'el-input-number',
        label: '左边距',
        name: 'left',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '上边距',
        name: 'top',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '宽度',
        name: 'width',
        required: false,
        placeholder: '该容器在1920px大屏中的宽度',
        value: 200
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 120
      }
    ]
  }
} satisfies WidgetTool
