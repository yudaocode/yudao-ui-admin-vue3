/*
 * @Descripttion: 图片json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:07:23
 * @LastEditors: qianlishi
 * @LastEditTime: 2021-09-28 14:14:51
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetImage = {
  code: 'widget-image',
  type: 'text',
  tabName: '文本栏',
  label: '图片',
  icon: 'icontupian',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '图片',
      },
      {
        type: 'el-switch',
        label: '开启旋转',
        name: 'startRotate',
        required: false,
        placeholder: '',
        value: false,
      },
      {
        type: 'el-slider',
        label: '旋转速度',
        name: 'rotationSpeed',
        required: false,
        placeholder: '',
        value: 70
      },
      {
        type: 'el-slider',
        label: '透明度',
        name: 'transparency',
        required: false,
        placeholder: '',
        value: 100
      },
      {
        type: 'el-input-number',
        label: '圆角',
        name: 'borderRadius',
        required: false,
        placeholder: '',
        value: '0'
      },
      {
        type: 'image-select',
        label: '图片地址',
        name: 'imageAdress',
        required: false,
        placeholder: '',
        value: '',
      },
      {
        type: 'vue-color',
        label: '背景颜色',
        name: 'background',
        required: false,
        placeholder: '',
      },
      // 默认关闭：开启后只在预览、匿名分享里点击图片放大查看，设计器里点击仍是选中、拖动
      {
        type: 'el-switch',
        label: '点击放大',
        name: 'clickZoom',
        required: false,
        placeholder: '',
        value: false
      },
      // 默认关闭：开启后在预览、匿名分享里铺满整个大屏、垫在其他组件下面，作为大屏背景（盖住大屏自身的背景图）；
      // 绑定动态数据时随数据切换背景（上游 IAEUB0）。设计器里仍按左边距、上边距、宽高显示，便于选中
      {
        type: 'el-switch',
        label: '作为大屏背景',
        name: 'asBackground',
        required: false,
        placeholder: '',
        value: false
      },
    ],
    // 数据：静态数据即上面的「图片地址」；动态数据取数据集第一行映射字段的值作图片地址，
    // 为空、地址无效或加载失败时显示「图片地址」配置的默认图（见 widgetImage.vue）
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
            name: '静态数据',
          },
          {
            code: 'dynamicData',
            name: '动态数据',
          },
        ],
        value: 'staticData',
      },
      {
        type: 'el-input-number',
        label: '刷新时间(毫秒)',
        name: 'refreshTime',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        value: 600000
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
        value: '',
      },
    ],
    // 坐标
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
        value: 300,
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 200,
      },
    ],
  }
} satisfies WidgetTool
