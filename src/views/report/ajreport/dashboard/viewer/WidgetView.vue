<template>
  <div>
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

<script lang="ts" setup>
import type { PropType } from 'vue'
import widgetComponents from '../components/widgets/registry'
import {
  getEntranceBinding,
  getEntranceConfig
} from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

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
  }
})

// 组件创建时定下是否播放：之后 entrance 变化（下一次刷新）不影响已渲染的组件
const playOnce = props.entrance
const entranceBinding = computed(() => {
  const config = getEntranceConfig(props.value?.setup)
  return getEntranceBinding(config, !!config && (config.loop || playOnce))
})
// 查看器以 v-model:value 绑定，声明保留（本组件不发出）
defineEmits(['update:value', 'input'])
</script>
