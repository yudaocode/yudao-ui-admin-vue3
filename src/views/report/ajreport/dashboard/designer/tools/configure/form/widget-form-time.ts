/*
 * @Descripttion: 时间筛选器
 * @Author: qianlishi qianlishi@anji-plus.com
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetFormTime = {
  code: 'widget-form-time',
  type: 'form',
  tabName: '表单',
  label: '时间筛选器',
  icon: 'iconshijianshaixuan',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '时间筛选器'
      },
      {
        type: 'el-select',
        label: '日期类型',
        name: 'dateType',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'datetimerange', name: 'yyyy-MM-dd HH:mm:ss' },
          { code: 'daterange', name: 'yyyy-MM-dd' },
          { code: 'monthrange', name: 'yyyyMM' },
          { code: 'monthrange2', name: 'yyyy-MM' },
          { code: 'daterange2', name: 'yyyyMMdd' }
        ],
        value: 'datetimerange'
      },
      {
        type: 'el-switch',
        label: '启用快捷选择',
        name: 'shortcuts',
        required: false,
        placeholder: '',
        value: true
      },
      {
        type: 'vue-color',
        label: '背景',
        name: 'select_background',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.5)'
      },
      [
        {
          // 以今天为基准：早于「今天往前 N 个单位」、晚于「今天往后 N 个单位」的日期不可选；数量为空不限制
          name: '可选范围',
          list: [
            {
              type: 'el-input-number',
              label: '往前数量',
              name: 'beforeNumber',
              required: false,
              placeholder: '为空不限制',
              value: undefined
            },
            {
              type: 'el-select',
              label: '往前单位',
              name: 'beforeType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'year', name: '年' },
                { code: 'month', name: '月' },
                { code: 'day', name: '天' }
              ],
              value: 'month'
            },
            {
              type: 'el-input-number',
              label: '往后数量',
              name: 'afterNumber',
              required: false,
              placeholder: '为空不限制',
              value: undefined
            },
            {
              type: 'el-select',
              label: '往后单位',
              name: 'afterType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'year', name: '年' },
                { code: 'month', name: '月' },
                { code: 'day', name: '天' }
              ],
              value: 'month'
            }
          ]
        }
      ],
      [
        {
          name: '组件联动',
          list: [
            {
              type: 'componentLinkage',
              label: '',
              name: 'componentLinkage',
              required: false,
              value: []
            }
          ]
        }
      ]
    ],
    data: [],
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
        value: 400
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '该容器在1080px大屏中的高度',
        value: 40
      }
    ]
  }
} satisfies WidgetTool
