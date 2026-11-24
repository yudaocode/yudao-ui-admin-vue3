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
</script>
