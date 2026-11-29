/*
 * 数字翻牌器：显示一个数值，数值变化时变化的位做翻牌动画；支持小数位数、千分位、前后缀、字号颜色。
 * 静态数据为一个数值；动态数据沿用文本组件的取数约定（chartType widget-text、字段用途 TEXT_PROPERTIES），取第一行
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetFlipNumber = {
  code: 'widget-flip-number',
  type: 'text',
  tabName: '文本栏',
  label: '数字翻牌器',
  icon: 'iconziyuan',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '数字翻牌器'
      },
      {
        type: 'el-input-text',
        label: '前缀',
        name: 'prefix',
        required: false,
        placeholder: '如 ¥',
        value: ''
      },
      {
        type: 'el-input-text',
        label: '后缀',
        name: 'suffix',
        required: false,
        placeholder: '如 元、%',
        value: '元'
      },
      {
        type: 'el-input-number',
        label: '小数位数',
        name: 'decimals',
        required: false,
        placeholder: '清空表示按原值显示',
        options: { min: 0, max: 10 },
        value: 2
      },
      {
        type: 'el-switch',
        label: '千分位',
        name: 'thousands',
        required: false,
        placeholder: '',
        value: true
      },
      {
        type: 'el-input-number',
        label: '字体字号',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: 48
      },
      {
        type: 'vue-color',
        label: '字体颜色',
        name: 'color',
        required: false,
        placeholder: '',
        value: '#FAD400'
      },
      {
        type: 'el-select',
        label: '文字粗细',
        name: 'fontWeight',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'normal', name: '正常' },
          { code: 'bold', name: '粗体' }
        ],
        value: 'bold'
      },
      {
        type: 'el-select',
        label: '对齐方式',
        name: 'textAlign',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'center', name: '居中' },
          { code: 'left', name: '左对齐' },
          { code: 'right', name: '右对齐' }
        ],
        value: 'center'
      },
      {
        type: 'vue-color',
        label: '翻牌背景',
        name: 'cardBackground',
        required: false,
        placeholder: '',
        value: 'rgba(16,58,110,0.9)'
      },
      {
        type: 'vue-color',
        label: '背景颜色',
        name: 'background',
        required: false,
        placeholder: '',
        value: 'rgba(0,0,0,0)'
      }
    ],
    // 数据
    data: [
      {
        type: 'el-radio-group',
        label: '数据类型',
        name: 'dataType',
        require: false,
        placeholder: '',
        selectValue: true,
        selectOptions: [
          {
            code: 'staticData',
            name: '静态数据'
          },
          {
            code: 'dynamicData',
            name: '动态数据'
          }
        ],
        value: 'staticData'
      },
      {
        type: 'el-input-number',
        label: '刷新时间(毫秒)',
        name: 'refreshTime',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        value: 30000
      },
      {
        type: 'el-button',
        label: '静态数据',
        name: 'staticData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: 1234567.89
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-text',
        dictKey: 'TEXT_PROPERTIES',
        value: ''
      }
    ],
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
        value: 520
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 80
      }
    ]
  }
} satisfies WidgetTool
