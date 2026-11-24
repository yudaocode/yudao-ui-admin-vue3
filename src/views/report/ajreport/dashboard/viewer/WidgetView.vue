<template>
  <div>
    <component :is="type" :value="value" :ispreview="true" :widget-index="index" />
  </div>
</template>

<script>
import widgetComponents from '../components/widgets/registry'

export default {
  name: 'WidgetTemp',
  components: widgetComponents,
  props: {
    type: String,
    value: {
      type: [Object],
      default: () => {}
    },
    index: {
      type: Number,
      default: 0
    } // 当前组件，在工作区变量widgetInWorkbench中的索引
  },
  emits: ['update:value', 'input'],
  data() {
    return {}
  },
  mounted() {},
  methods: {}
}
// TODO @AI：需要优化下代码么？DONE：和 widget.vue 重复的 48 个组件导入与注册移到同目录的 registry.js 共用（W2），type 的解析和未知类型的表现不变
// TODO @AI：这个文件怎么教 temp，有点怪！！DONE：它是预览时的组件壳（后台预览和匿名分享共用），W1 从 designer/widget/temp.vue 改名为 viewer/WidgetView.vue，和预览页放在一起；内容和组件名不变
</script>
