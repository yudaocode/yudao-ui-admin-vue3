/*
 * 一维码：把一段文本画成 CODE128 条码，可设线条颜色、条码底色、左右留白、是否显示文字、文字大小。
 * 只支持英文、数字和常用符号（可打印 ASCII），字符串的前导零原样保留。
 * 数据同二维码：静态数据为一段文本；动态数据沿用文本组件的取数约定（chartType widget-text、字段用途 TEXT_PROPERTIES），取第一行
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetBarcode = {
  code: 'widget-barcode',
  type: 'text',
  tabName: '文本栏',
  label: '一维码',
  icon: 'iconliebiao',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '一维码'
      },
      {
        type: 'vue-color',
        label: '线条颜色',
        name: 'lineColor',
        required: false,
        placeholder: '',
        value: '#000000'
      },
      {
        type: 'vue-color',
        label: '条码底色',
        name: 'barcodeBackground',
        required: false,
        placeholder: '',
        value: '#FFFFFF'
      },
      {
        // 单位同线宽 2 的条码，随组件缩放；20 约为 CODE128 要求的 10 个模块静区；上下固定 4
        type: 'el-input-number',
        label: '左右留白',
        name: 'margin',
        required: false,
        placeholder: '扫码需要的两侧空白',
        options: { min: 0, max: 50 },
        value: 20
      },
      {
        type: 'el-switch',
        label: '显示文字',
        name: 'displayValue',
        required: false,
        placeholder: '',
        value: true
      },
      {
        // 单位同留白，随组件缩放
        type: 'el-input-number',
        label: '文字大小',
        name: 'fontSize',
        required: false,
        placeholder: '',
        options: { min: 1 },
        value: 20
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
        type: 'el-input-text',
        label: '条码内容',
        name: 'staticData',
        required: false,
        placeholder: '英文、数字或常用符号',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: '0012345678'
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
        value: 300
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
