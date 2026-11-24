// 大屏根配置（选中画布空白处时右侧面板显示的「大屏设置」），原在 tools/index.js
import type { ScreenConfig } from '@/views/report/ajreport/dashboard/designer/tools/types'

export const screenConfig = {
  code: 'screen',
  type: 'screen',
  label: '大屏设置',
  icon: '',
  options: {
    setup: [
      {
        type: 'el-input-number',
        label: '大屏宽度',
        name: 'width',
        required: false,
        placeholder: 'px',
        value: '1920'
      },
      {
        type: 'el-input-number',
        label: '大屏高度',
        name: 'height',
        required: false,
        placeholder: 'px',
        value: '1080'
      },
      {
        type: 'el-input-text',
        label: '标题',
        name: 'title',
        require: false,
        placeholder: '',
        value: '大屏'
      },
      {
        type: 'el-input-textarea',
        label: '大屏简介',
        name: 'description',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'vue-color',
        label: '背景颜色',
        name: 'backgroundColor',
        required: false,
        placeholder: '',
        value: '#1E1E1E'
      },
      {
        type: 'image-select',
        label: '图片地址',
        name: 'backgroundImageUrl',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'el-slider',
        label: '刷新间隔(秒)',
        name: 'refreshSeconds',
        require: false,
        placeholder: '',
        value: 0,
        options: {
          step: 1800,
          min: 0,
          max: 14400,
          showStops: true
        }
      }
    ],
    data: [],
    position: []
  }
} satisfies ScreenConfig
