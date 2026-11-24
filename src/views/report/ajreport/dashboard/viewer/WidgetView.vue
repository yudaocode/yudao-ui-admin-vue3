<template>
  <div>
    <component :is="type" :value="value" :ispreview="true" :widget-index="index" />
  </div>
</template>

<script lang="ts" setup>
import type { PropType } from 'vue'
import widgetComponents from '../components/widgets/registry'

// 渲染组件按注册表本地注册：<component :is="type"> 用保存的 type 按原样、转驼峰、首字母大写匹配，匹配不到照旧当未知元素渲染
defineOptions({ name: 'WidgetTemp', components: widgetComponents })

defineProps({
  type: String,
  value: {
    type: Object as PropType<Record<string, any>>,
    default: () => {} // 原样保留：箭头函数体返回 undefined
  },
  // 当前组件，在工作区变量widgetInWorkbench中的索引
  index: {
    type: Number,
    default: 0
  }
})
// 查看器以 v-model:value 绑定，声明保留（本组件不发出）
defineEmits(['update:value', 'input'])
</script>
