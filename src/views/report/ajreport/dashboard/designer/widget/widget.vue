<template>
  <draggable-resizable
    :step="step"
    :width="widgetsWidth"
    :height="widgetsHeight"
    :disabled="widgetDisabled"
    :left="widgetsLeft"
    :top="widgetsTop"
    ref="draggable"
    :index="index"
    @focus="handleFocus"
    @blur="handleBlur"
  >
    <!-- :z-index="-1" -->
    <component :is="type" :widget-index="index" :value="value" />
  </draggable-resizable>
</template>

<script>
// TODO @AI：需要优化下代码么？DONE：和 temp.vue 重复的 48 个组件导入与注册移到同目录的 registry.js 共用（W2），type 的解析和未知类型的表现不变；拖拽容器和下面的方法没有改，未用的 handleBoundary 等留给后续批
import DraggableResizable from '@/views/report/ajreport/dashboard/designer/support/DraggableResizable.vue'
import widgetComponents from './registry'

export default {
  name: 'Widget',
  components: {
    DraggableResizable,
    ...widgetComponents
  },
  props: {
    /*
    widget-text widget-marquee widget-href widget-time widget-image widget-slider widget-video widget-table widget-iframe widget-universal
    widget-linechart widget-barlinechart widget-piechart widget-hollow-piechart widget-funnel widget-gauge widget-china-map
    */
    index: Number, // 当前组件，在工作区变量widgetInWorkbench中的索引
    type: String,
    bigscreen: Object,
    value: {
      type: [Object],
      default: () => {}
    },
    step: Number
  },
  emits: ['update:value', 'input', 'onActivated'],
  data() {
    return {
      data: {
        setup: {},
        data: {},
        position: {}
        /*        leftMargin: null,
        topMargin: null*/
      }
    }
  },
  computed: {
    widgetsWidth() {
      return this.value.position.width
    },
    widgetsHeight() {
      return this.value.position.height
    },
    widgetsLeft() {
      return this.value.position.left // >= this.leftMargin ? this.leftMargin : this.value.position.left;
    },
    widgetsTop() {
      return this.value.position.top // >= this.topMargin ? this.topMargin : this.value.position.top;
    },
    widgetsZIndex() {
      return this.value.position.zIndex || 1
    },
    widgetDisabled() {
      return this.value.position.disabled || false
    }
  },
  mounted() {},
  methods: {
    handleFocus({ index, left, top, width, height }) {},
    handleBlur({ index, left, top, width, height }) {
      this.$emit('onActivated', { index, left, top, width, height })
      this.$refs.draggable.setActive(true)
      // 处理widget超出workbench的问题
      //this.handleBoundary({ index, left, top, width, height })
    },
    handleBoundary({ index, left, top, width, height }) {
      // 计算workbench的X轴边界值
      // 组件距离左侧宽度 + 组件宽度 > 大屏总宽度时，右侧边界值 = (大屏宽度 - 组件宽度)；左侧边界值 = 0
      const { bigscreenWidth, bigscreenHeight } = this.bigscreen
      const xBoundaryValue =
        left + width > bigscreenWidth ? bigscreenWidth - width : left < 0 ? 0 : left
      // 初始化X轴边界值
      this.leftMargin = left
      // 计算Y轴边界值
      const yBoundaryValue =
        top + height > bigscreenHeight ? bigscreenHeight - height : top < 0 ? 0 : top
      // 初始化Y轴边界值
      this.topMargin = top
      // 若位置超出边界值则重新设置位置
      if (this.leftMargin != xBoundaryValue || this.topMargin != yBoundaryValue) {
        this.$nextTick(() => {
          this.leftMargin = xBoundaryValue
          this.topMargin = yBoundaryValue
          this.$emit('onActivated', {
            index,
            left: xBoundaryValue,
            top: yBoundaryValue,
            width,
            height
          })
        })
      }
    }
  }
}
// TODO @AI：unocss？！
</script>

<style scoped lang="scss">
.vue-draggalbe {
  position: absolute;
}

.widget-active {
  cursor: move;
  background-color: rgb(115 170 229 / 50%);
  border: 1px dashed #09f;
}

.avue-draggable {
  padding: 0 !important;
}
</style>
