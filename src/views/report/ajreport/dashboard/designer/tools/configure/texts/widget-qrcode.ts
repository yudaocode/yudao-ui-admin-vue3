/*
 * 二维码：把一段文本或链接画成二维码，可设前景色、底色、留白、容错级别。
 * 静态数据为一段文本；动态数据沿用文本组件的取数约定（chartType widget-text、字段用途 TEXT_PROPERTIES），取第一行
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetQrcode = {
  code: 'widget-qrcode',
  type: 'text',
  tabName: '文本栏',
  label: '二维码',
  icon: 'iconshouji',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '二维码'
      },
      {
        type: 'vue-color',
        label: '前景色',
        name: 'foreground',
        required: false,
        placeholder: '',
        value: '#000000'
      },
      {
        type: 'vue-color',
        label: '二维码底色',
        name: 'qrBackground',
        required: false,
        placeholder: '',
        value: '#FFFFFF'
      },
      {
        type: 'el-input-number',
        label: '留白',
        name: 'margin',
        required: false,
        placeholder: '四周空白的格数',
        options: { min: 0, max: 10 },
        value: 1
      },
      {
        type: 'el-select',
        label: '容错级别',
        name: 'errorLevel',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'auto', name: '自动' },
          { code: 'L', name: '低（7%）' },
          { code: 'M', name: '中（15%）' },
          { code: 'Q', name: '较高（25%）' },
          { code: 'H', name: '高（30%）' }
        ],
        value: 'auto'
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
        type: 'el-input-textarea',
        label: '二维码内容',
        name: 'staticData',
        required: false,
        placeholder: '文本或链接',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: 'https://example.com'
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
        value: 200
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 200
      }
    ]
  }
} satisfies WidgetTool
