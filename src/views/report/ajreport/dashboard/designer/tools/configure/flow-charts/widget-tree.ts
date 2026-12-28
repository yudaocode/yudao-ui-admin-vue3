/**
 * 树图 json：数据为「节点编号、父节点编号、名称、数值」的行，父节点为空或 0 时为根，建树规则同表格树形行（见 tableTree.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowMarginGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from './common'

export const widgetTree = {
  code: 'widget-tree',
  type: 'treemap',
  tabName: '层级图',
  label: '树图',
  icon: 'iconzuzhijigou',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '图层名称',
        name: 'layerName',
        required: false,
        value: '树图'
      },
      { type: 'vue-color', label: '背景颜色', name: 'background', required: false, value: '' },
      [
        {
          name: '树图设置',
          list: [
            {
              type: 'el-select',
              label: '布局',
              name: 'treeLayout',
              required: false,
              selectOptions: [
                { code: 'orthogonal', name: '正交' },
                { code: 'radial', name: '径向' }
              ],
              value: 'orthogonal'
            },
            {
              type: 'el-select',
              label: '方向(正交)',
              name: 'treeOrient',
              required: false,
              selectOptions: [
                { code: 'LR', name: '从左到右' },
                { code: 'RL', name: '从右到左' },
                { code: 'TB', name: '从上到下' },
                { code: 'BT', name: '从下到上' }
              ],
              value: 'LR'
            },
            {
              // 径向布局固定曲线
              type: 'el-select',
              label: '连线(正交)',
              name: 'treeEdgeShape',
              required: false,
              selectOptions: [
                { code: 'curve', name: '曲线' },
                { code: 'polyline', name: '折线' }
              ],
              value: 'curve'
            },
            {
              type: 'el-switch',
              label: '点击展开折叠',
              name: 'treeExpand',
              required: false,
              value: true
            },
            {
              // 开启点击展开折叠时生效：0 只显示根，-1 全部展开
              type: 'el-input-number',
              label: '默认展开层级',
              name: 'treeInitialDepth',
              required: false,
              value: -1,
              options: { min: -1, precision: 0 }
            },
            {
              type: 'el-switch',
              label: '缩放平移',
              name: 'treeRoam',
              required: false,
              value: false
            },
            {
              // 数据里有多个根时，挂到这个名称的虚拟根下
              type: 'el-input-text',
              label: '根节点名称',
              name: 'treeRootName',
              required: false,
              value: '全部'
            },
            {
              type: 'el-input-number',
              label: '节点大小',
              name: 'treeSymbolSize',
              required: false,
              value: 8
            },
            {
              type: 'vue-color',
              label: '连线颜色',
              name: 'treeLineColor',
              required: false,
              value: '#4a6b8a'
            }
          ]
        },
        flowTitleGroup('树图'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowMarginGroup(),
        flowColorGroup()
      ]
    ],
    // 样例：两个根（总部、海外），挂到虚拟根「全部」下
    data: flowDataItems('widget-tree', 'TREE_PROPERTIES', [
      { id: 1, parent: 0, name: '总部', value: 120 },
      { id: 2, parent: 1, name: '研发中心', value: 60 },
      { id: 3, parent: 1, name: '市场部', value: 40 },
      { id: 4, parent: 2, name: '前端组', value: 25 },
      { id: 5, parent: 2, name: '后端组', value: 35 },
      { id: 6, parent: 0, name: '海外', value: 30 },
      { id: 7, parent: 6, name: '新加坡', value: 30 }
    ]),
    position: flowPositionItems(600, 400)
  }
} satisfies WidgetTool
