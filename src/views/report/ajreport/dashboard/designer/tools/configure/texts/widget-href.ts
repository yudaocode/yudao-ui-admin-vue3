/*
 * @Descripttion: 超链接文本
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:03:58
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:16:21
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetHref = {
  code: 'widget-href',
  type: 'text',
  tabName: '文本栏',
  label: '超链接',
  icon: 'iconchaolianjie',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '超链接',
      },
      {
        type: 'el-input-text',
        label: '文本内容',
        name: 'text',
        required: false,
        placeholder: '',
        value: '超链接',
      },
      {
        type: 'el-input-number',
        label: '字体字号',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: '26',
      },
      {
        type: 'vue-color',
        label: '字体颜色',
        name: 'color',
        required: false,
        placeholder: '',
        value: '#FAD400',
      },
      {
        type: 'el-input-number',
        label: '字体间距',
        name: 'letterSpacing',
        required: false,
        placeholder: '',
        value: '0',
      },
      {
        type: 'vue-color',
        label: '字体背景',
        name: 'background',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.5)',
      },
      {
        type: 'el-select',
        label: '文字粗细',
        name: 'fontWeight',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'normal', name: '正常' },
          { code: 'bold', name: '粗体' },
          { code: 'bolder', name: '特粗体' },
          { code: 'lighter', name: '细体' }
        ],
        value: 'normal'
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
          { code: 'right', name: '右对齐' },
        ],
        value: 'center'
      },
      {
        // 默认顶部，同原来：旧大屏载入时缺的项按这里的默认值补，编辑其它项保存后也仍在顶部
        type: 'el-select',
        label: '垂直对齐',
        name: 'verticalAlign',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'top', name: '顶部' },
          { code: 'center', name: '居中' },
          { code: 'bottom', name: '底部' },
        ],
        value: 'top'
      },
      {
        type: 'el-radio-group',
        label: '跳转方式',
        name: 'jumpMode',
        required: false,
        placeholder: '',
        selectOptions: [
          {
            code: 'self',
            name: '本窗口',
          },
          {
            code: 'other',
            name: '新窗口',
          },
        ],
        value: 'self',
      },
      {
        type: 'el-input-text',
        label: '超链地址',
        name: 'linkAdress',
        required: false,
        placeholder: '',
        value: 'http://www.baidu.com',
      },
      {
        // 只显示 http、https 或本站路径的图片，与文字同在链接内
        type: 'image-select',
        label: '图标',
        name: 'iconUrl',
        required: false,
        placeholder: '',
        value: '',
      },
      {
        type: 'el-select',
        label: '图标位置',
        name: 'iconPosition',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'left', name: '左图右文' },
          { code: 'right', name: '左文右图' },
          { code: 'top', name: '上图下文' },
          { code: 'bottom', name: '上文下图' },
        ],
        value: 'left'
      },
      {
        type: 'el-input-number',
        label: '图标大小',
        name: 'iconSize',
        required: false,
        placeholder: '',
        value: 24,
      },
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
        value: 100,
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
