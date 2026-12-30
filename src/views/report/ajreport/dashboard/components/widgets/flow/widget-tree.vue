<!--
  树图：静态数据、动态数据都是「节点编号、父节点编号、名称、数值」的行，父节点为空或 0 时为根。
  建树复用表格树形行的规则（见 texts/table-tree.ts）：缺父的行升为根、环断开、重复编号挂成叶子，都不丢行。
  ECharts 树图只有一个根：数据里有多个根时，挂到「根节点名称」配置的虚拟根下
-->
<script lang="ts" setup>
import { TreeChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import {
  toName,
  toNumber
} from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'
import { buildTreeRows, nestTreeRows } from '../texts/table-tree'
import { buildColors, buildTitle, buildTooltip, encodeHTML } from '../stat/stat-options'

// 宿主的 ECharts 按需注册里没有树图，在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([TreeChart])

defineOptions({ name: 'WidgetTree' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

interface TreeNode {
  name: string
  value?: number
  children?: TreeNode[]
}

const LABEL_POSITION = {
  LR: ['left', 'right'],
  RL: ['right', 'left'],
  TB: ['top', 'bottom'],
  BT: ['bottom', 'top']
} // 各方向下，有子节点的标签、叶子标签的位置

let roots: TreeNode[] = []
const options = ref<any>({ series: [] })

/** 提示：从根到当前节点的路径，有数值时带上数值 */
function tooltipFormatter(params) {
  const path = (params.treeAncestors || [])
    .slice(1)
    .map((item) => item.name)
    .join(' / ')
  const value = params.value === undefined || params.value === null ? '' : `：${params.value}`
  return encodeHTML(`${path || params.name}${value}`)
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const colors = buildColors(setup)
  const radial = setup.treeLayout === 'radial'
  const orient = setup.treeOrient in LABEL_POSITION ? setup.treeOrient : 'LR'
  const [labelPosition, leafPosition] = radial ? [undefined, undefined] : LABEL_POSITION[orient]
  const depth = Number(setup.treeInitialDepth)
  const data = roots.length > 1 ? [{ name: setup.treeRootName || '全部', children: roots }] : roots
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    series: [
      {
        type: 'tree',
        data,
        layout: radial ? 'radial' : 'orthogonal',
        orient,
        // ECharts 只有正交布局支持折线，径向布局固定曲线
        edgeShape: !radial && setup.treeEdgeShape === 'polyline' ? 'polyline' : 'curve',
        // 小于 0 或未配置时全部展开
        initialTreeDepth: Number.isInteger(depth) && depth >= 0 ? depth : -1,
        expandAndCollapse: setup.treeExpand !== false,
        roam: !!setup.treeRoam,
        symbolSize: setup.treeSymbolSize ?? 8,
        left: setup.marginLeft,
        right: setup.marginRight,
        top: setup.marginTop,
        bottom: setup.marginBottom,
        itemStyle: colors.length ? { color: colors[0], borderColor: colors[0] } : undefined,
        lineStyle: { color: setup.treeLineColor || '#4a6b8a', width: 1.5 },
        label: {
          show: setup.isShow !== false,
          position: labelPosition,
          color: setup.fontColor,
          fontSize: setup.fontSize,
          formatter: (params) =>
            setup.isShowValue && params.value !== undefined && params.value !== null
              ? `${params.name}\n${params.value}`
              : params.name
        },
        leaves: { label: { position: leafPosition } },
        emphasis: { focus: 'descendant' }
      }
    ]
  }
}

/** 静态数据和动态数据（已整理成行数组，见 useFlowChartData）按同一规则建树；名称为空时用节点编号 */
function renderingFn(rows: unknown[]) {
  const treeRows = buildTreeRows(rows, { idKey: 'id', parentKey: 'parent' }).rows
  roots = nestTreeRows<TreeNode>(treeRows, (item) => {
    const value = toNumber(item.row && item.row.value)
    const node: TreeNode = { name: toName(item.row && item.row.name) || item.key }
    if (Number.isFinite(value)) {
      node.value = value
    }
    return node
  })
  editorOptions()
}

watch(
  () => props.value!.setup,
  () => editorOptions(),
  { deep: true }
)

setOptionsData()
registerLinkageTarget() // 联动-目标组件逻辑
</script>

<template>
  <div :style="styleObj">
    <Echart
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
