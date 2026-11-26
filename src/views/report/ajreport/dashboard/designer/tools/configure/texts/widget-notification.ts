/*
 * 通知：预览、分享时按数据弹出宿主的通知（element-plus 的 ElNotification），设计器里显示配置预览。
 * 参考上游 AJ-Report PR !31（通知，开发中）：数据为 [{ title, message, type }]，静态数据或数据集字段映射
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetNotification = {
  code: 'widget-notification',
  type: 'text',
  tabName: '文本栏',
  label: '通知',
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
        value: '通知'
      },
      {
        type: 'el-select',
        label: '默认类型',
        name: 'notifyType',
        required: false,
        placeholder: '数据没有类型、或类型不合法时使用',
        selectOptions: [
          { code: 'info', name: '消息' },
          { code: 'success', name: '成功' },
          { code: 'warning', name: '警告' },
          { code: 'error', name: '错误' }
        ],
        value: 'info'
      },
      {
        type: 'el-input-number',
        label: '停留时间(毫秒)',
        name: 'duration',
        required: false,
        placeholder: '0 表示不自动关闭',
        value: 4500
      },
      {
        type: 'el-select',
        label: '弹出位置',
        name: 'position',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'top-right', name: '右上' },
          { code: 'top-left', name: '左上' },
          { code: 'bottom-right', name: '右下' },
          { code: 'bottom-left', name: '左下' }
        ],
        value: 'top-right'
      },
      {
        type: 'el-input-number',
        label: '每轮最多弹出',
        name: 'maxCount',
        required: false,
        placeholder: '每次取数最多弹出的条数',
        value: 5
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
        value: [{ title: '通知', message: '这是一条通知', type: 'info' }]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-notification',
        dictKey: 'NOTIFICATION_PROPERTIES',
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
