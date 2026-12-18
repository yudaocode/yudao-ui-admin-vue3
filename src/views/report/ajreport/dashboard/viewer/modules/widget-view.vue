<script lang="ts" setup>
import type { PropType } from 'vue'

import {
  getEntranceBinding,
  getEntranceConfig
} from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

import widgetComponents from '../../components/widgets/registry'

// 渲染组件按注册表本地注册：<component :is="type"> 用保存的 type 按原样、转驼峰、首字母大写匹配，匹配不到当未知元素渲染
defineOptions({ name: 'WidgetTemp', components: widgetComponents })

const props = defineProps({
  type: String,
  value: {
    type: Object as PropType<Record<string, any>>,
    default: () => {} // 箭头函数体返回 undefined，即无默认值
  },
  // 当前组件，在工作区变量widgetInWorkbench中的索引
  index: {
    type: Number,
    default: 0
  },
  // 是否播放一次性的入场动画：查看器只在打开大屏后的第一次渲染传 true，定时刷新重建时传 false（循环动画不受影响）
  entrance: {
    type: Boolean,
    default: false
  },
  // 宽度自适应时窗口宽度又变化的伸缩比（见查看器 layoutRatio）：按它用样式伸缩组件的左边距、宽度，不改组件数据；为 1 时不处理
  fluidScale: {
    type: Number,
    default: 1
  }
})

// 组件创建时定下是否播放：之后 entrance 变化（下一次刷新）不影响已渲染的组件
const playOnce = props.entrance
const entranceBinding = computed(() => {
  const config = getEntranceConfig(props.value?.setup)
  return getEntranceBinding(config, !!config && (config.loop || playOnce))
})
const fluidStyle = computed(() => {
  const position = props.value?.position
  if (props.fluidScale === 1 || !position) {
    return undefined
  }
  return {
    '--aj-fluid-left': (Number(position.left) || 0) * props.fluidScale + 'px',
    '--aj-fluid-width': (Number(position.width) || 0) * props.fluidScale + 'px'
  }
})
// 查看器以 v-model:value 绑定，声明保留（本组件不发出）
defineEmits(['update:value', 'input'])
</script>

<template>
  <div :class="fluidStyle ? 'aj-dashboard-fluid-widget' : ''" :style="fluidStyle">
    <!-- 入场动画的 class、style 透传到组件根元素（组件自己按 left、top 绝对定位，动画以组件为中心）；不播放时不加任何属性 -->
    <component
      :is="type"
      :value="value"
      :ispreview="true"
      :widget-index="index"
      v-bind="entranceBinding"
    />
  </div>
</template>

<!-- 组件根元素的 left、width 是行内样式，要用 !important 覆盖；不 scoped，限定在本组件专属类的直接子元素。
     作为大屏背景的图片（data-background）本来就铺满画布，不伸缩 -->
<style lang="scss">
.aj-dashboard-fluid-widget > :not([data-background]) {
  left: var(--aj-fluid-left) !important;
  width: var(--aj-fluid-width) !important;
}
</style>
