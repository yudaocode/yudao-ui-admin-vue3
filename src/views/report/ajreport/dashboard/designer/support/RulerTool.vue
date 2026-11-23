<!--
 * @Descripttion: 替代 vue-ruler-tool：上、左标尺 + 从标尺拖出的水平/垂直辅助线
 *   属性：v-model（modelValue，辅助线数组 [{ type: 'h' | 'v', site }]）、visible（可 v-model:visible）、position、isHotKey、
 *        isScaleRevise、contentLayout、parent、stepLength
 *   插槽：default（被标尺包裹的内容）
 *   行为对齐 vue-ruler-tool 1.2.4：从标尺按下鼠标拖出辅助线；拖动已有辅助线；拖回标尺区域删除；按 R 键显示、隐藏标尺。
 *   说明：刻度数字由本组件用 innerHTML 写入（设计器的 initVueRulerTool 也会按大屏尺寸重写），
 *   不用 v-for 渲染，避免和外部重写 DOM 冲突。
-->
<template>
  <div :style="wrapperStyle" class="vue-ruler-wrapper" @selectstart.prevent>
    <section v-show="rulerToggle">
      <div ref="horizontalRuler" class="vue-ruler-h" @mousedown.stop="horizontalDragRuler"></div>
      <div ref="verticalRuler" class="vue-ruler-v" @mousedown.stop="verticalDragRuler"></div>
      <div :style="{ top: verticalDottedTop + 'px' }" class="vue-ruler-ref-dot-h"></div>
      <div :style="{ left: horizontalDottedLeft + 'px' }" class="vue-ruler-ref-dot-v"></div>
      <div
        v-for="item in lineList"
        :key="item.id"
        :title="item.title"
        :style="getLineStyle(item)"
        :class="`vue-ruler-ref-line-${item.type}`"
        @mousedown="handleDragLine(item)"
      ></div>
    </section>
    <div ref="content" class="vue-ruler-content" :style="contentStyle">
      <slot></slot>
    </div>
    <div v-show="isDrag" class="vue-ruler-content-mask"></div>
  </div>
</template>

<script>
// TODO @AI：代码风格，unocss 调整下；
export default {
  name: 'RulerTool',
  props: {
    // 规定元素的定位类型
    position: {
      type: String,
      default: 'relative',
      validator: (val) => ['absolute', 'fixed', 'relative', 'static', 'inherit'].indexOf(val) !== -1
    },
    // 热键开关
    isHotKey: {
      type: Boolean,
      default: true
    },
    // 刻度修正（根据 content 进行刻度重置）
    isScaleRevise: {
      type: Boolean,
      default: false
    },
    // 预置参考线：{ type: 'h', site: 50 }, { type: 'v', site: 180 }
    modelValue: {
      type: Array,
      default: () => []
    },
    // 内容部分布局
    contentLayout: {
      type: Object,
      default: () => ({ top: 0, left: 0 })
    },
    // 以父元素的大小作为标尺大小
    parent: {
      type: Boolean,
      default: false
    },
    visible: {
      type: Boolean,
      default: true
    },
    // 步长
    stepLength: {
      type: Number,
      default: 50,
      validator: (val) => val % 10 === 0
    }
  },
  emits: ['update:modelValue', 'update:visible'],
  data() {
    return {
      size: 17,
      left_top: 18, // 内容左上填充
      windowWidth: 0, // 窗口宽度
      windowHeight: 0, // 窗口高度
      xScale: [], // 水平刻度
      yScale: [], // 垂直刻度
      topSpacing: 0, // 标尺与窗口上间距
      leftSpacing: 0, // 标尺与窗口左间距
      isDrag: false,
      dragFlag: '', // 拖动开始标记，可能值 x（从水平标尺开始拖动）、y（从垂直标尺开始拖动）、h、v（拖动已有的线）
      horizontalDottedLeft: -999, // 水平虚线位置
      verticalDottedTop: -999, // 垂直虚线位置
      rulerWidth: 0, // 垂直标尺的宽度
      rulerHeight: 0, // 水平标尺的高度
      dragLineId: '', // 被移动线的 ID
      keyCode: {
        r: 82
      }, // 快捷键参数
      rulerToggle: true // 标尺辅助线显示开关
    }
  },
  computed: {
    wrapperStyle() {
      return {
        width: this.windowWidth + 'px',
        height: this.windowHeight + 'px',
        position: this.position
      }
    },
    contentStyle() {
      return {
        left: this.contentLayout.left + 'px',
        top: this.contentLayout.top + 'px',
        padding: this.left_top + 'px 0px 0px ' + this.left_top + 'px'
      }
    },
    lineList() {
      let hCount = 0
      let vCount = 0
      return (this.modelValue || []).map((item) => {
        const isH = item.type === 'h'
        return {
          id: `${item.type}_${isH ? hCount++ : vCount++}`,
          type: item.type,
          title: item.site.toFixed(2) + 'px',
          [isH ? 'top' : 'left']: item.site / (this.stepLength / 50) + this.size
        }
      })
    }
  },
  watch: {
    visible: {
      handler(visible) {
        this.rulerToggle = visible
      },
      immediate: true
    }
  },
  mounted() {
    document.addEventListener('mousemove', this.dottedLineMove, false)
    document.addEventListener('mouseup', this.dottedLineUp, false)
    document.addEventListener('keyup', this.keyboard, false)
    this.init()
    window.addEventListener('resize', this.windowResize, false)
  },
  beforeUnmount() {
    document.removeEventListener('mousemove', this.dottedLineMove, false)
    document.removeEventListener('mouseup', this.dottedLineUp, false)
    document.removeEventListener('keyup', this.keyboard, false)
    window.removeEventListener('resize', this.windowResize, false)
  },
  methods: {
    init() {
      this.box()
      this.scaleCalc()
      this.renderScale()
    },
    windowResize() {
      this.xScale = []
      this.yScale = []
      this.init()
    },
    // 把刻度数字写进上、左标尺（innerHTML：外部也会重写这两个节点）
    renderScale() {
      const h = this.$refs.horizontalRuler
      const v = this.$refs.verticalRuler
      if (h) {
        h.innerHTML = this.xScale
          .map((item, index) => `<span class="n" style="left: ${index * 50 + 2}px;">${item.id}</span>`)
          .join('')
      }
      if (v) {
        v.innerHTML = this.yScale
          .map((item, index) => `<span class="n" style="top: ${index * 50 + 2}px;">${item.id}</span>`)
          .join('')
      }
    },
    getLineStyle({ type, top, left }) {
      return type === 'h' ? { top: top + 'px' } : { left: left + 'px' }
    },
    handleDragLine({ type, id }) {
      return type === 'h' ? this.dragHorizontalLine(id) : this.dragVerticalLine(id)
    },
    // 获取窗口宽与高
    box() {
      if (this.isScaleRevise) {
        // 根据内容部分进行刻度修正
        const content = this.$refs.content
        const contentLeft = content.offsetLeft
        const contentTop = content.offsetTop
        this.getCalcRevise(this.xScale, contentLeft)
        this.getCalcRevise(this.yScale, contentTop)
      }
      if (this.parent) {
        const style = window.getComputedStyle(this.$el.parentNode, null)
        this.windowWidth = parseInt(style.getPropertyValue('width'), 10)
        this.windowHeight = parseInt(style.getPropertyValue('height'), 10)
      } else {
        this.windowWidth = document.documentElement.clientWidth - this.leftSpacing
        this.windowHeight = document.documentElement.clientHeight - this.topSpacing
      }
      this.rulerWidth = this.$refs.verticalRuler.clientWidth
      this.rulerHeight = this.$refs.horizontalRuler.clientHeight
      this.setSpacing()
    },
    setSpacing() {
      const h = this.$refs.horizontalRuler
      const v = this.$refs.verticalRuler
      if (!h || !v) return
      this.topSpacing = h.getBoundingClientRect().y
      this.leftSpacing = v.getBoundingClientRect().x
    },
    // 计算刻度
    scaleCalc() {
      this.getCalc(this.xScale, this.windowWidth)
      this.getCalc(this.yScale, this.windowHeight)
    },
    // 获取刻度方法
    getCalc(array, length) {
      for (let i = 0; i < (length * this.stepLength) / 50; i += this.stepLength) {
        if (i % this.stepLength === 0) {
          array.push({ id: i })
        }
      }
    },
    // 获取矫正刻度方法
    getCalcRevise(array, length) {
      for (let i = 0; i < length; i += 1) {
        if (i % this.stepLength === 0 && i + this.stepLength <= length) {
          array.push({ id: i })
        }
      }
    },
    // 生成一个参考线
    newLine(val) {
      this.isDrag = true
      this.dragFlag = val
    },
    // 虚线移动
    dottedLineMove($event) {
      if (!this.isDrag) return
      this.setSpacing()
      switch (this.dragFlag) {
        case 'x':
        case 'h':
          this.verticalDottedTop = $event.pageY - this.topSpacing
          break
        case 'y':
        case 'v':
          this.horizontalDottedLeft = $event.pageX - this.leftSpacing
          break
        default:
          break
      }
    },
    // 虚线松开
    dottedLineUp($event) {
      this.setSpacing()
      if (this.isDrag) {
        this.isDrag = false
        const cloneList = JSON.parse(JSON.stringify(this.modelValue || []))
        switch (this.dragFlag) {
          case 'x':
            cloneList.push({
              type: 'h',
              site: ($event.pageY - this.topSpacing - this.size) * (this.stepLength / 50)
            })
            this.$emit('update:modelValue', cloneList)
            break
          case 'y':
            cloneList.push({
              type: 'v',
              site: ($event.pageX - this.leftSpacing - this.size) * (this.stepLength / 50)
            })
            this.$emit('update:modelValue', cloneList)
            break
          case 'h':
            this.dragCalc(cloneList, $event.pageY, this.topSpacing, this.rulerHeight, 'h')
            this.$emit('update:modelValue', cloneList)
            break
          case 'v':
            this.dragCalc(cloneList, $event.pageX, this.leftSpacing, this.rulerWidth, 'v')
            this.$emit('update:modelValue', cloneList)
            break
          default:
            break
        }
        this.verticalDottedTop = this.horizontalDottedLeft = -10
      }
    },
    // 拖动已有的线：拖回标尺区域则移到不可见位置（等于删除），否则更新位置
    dragCalc(list, page, spacing, ruler, type) {
      let index
      this.lineList.forEach((item, i) => {
        if (item.id === this.dragLineId) {
          index = i
        }
      })
      if (index === undefined) return
      if (page - spacing < ruler) {
        list.splice(index, 1, {
          type,
          site: -600
        })
      } else {
        list.splice(index, 1, {
          type,
          site: (page - spacing - this.size) * (this.stepLength / 50)
        })
      }
    },
    // 水平标尺处按下鼠标
    horizontalDragRuler() {
      this.newLine('x')
    },
    // 垂直标尺处按下鼠标
    verticalDragRuler() {
      this.newLine('y')
    },
    // 水平线处按下鼠标
    dragHorizontalLine(id) {
      this.isDrag = true
      this.dragFlag = 'h'
      this.dragLineId = id
    },
    // 垂直线处按下鼠标
    dragVerticalLine(id) {
      this.isDrag = true
      this.dragFlag = 'v'
      this.dragLineId = id
    },
    // 键盘事件：R 键显示、隐藏标尺（在输入框里打字时不触发）
    keyboard($event) {
      if (!this.isHotKey) return
      const target = $event.target
      const tag = target && target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable)) return
      if ($event.keyCode === this.keyCode.r) {
        this.rulerToggle = !this.rulerToggle
        this.$emit('update:visible', this.rulerToggle)
        this.left_top = this.rulerToggle ? 18 : 0
      }
    }
  }
}
</script>

<style lang="scss">
.aj-dashboard-designer {
  .vue-ruler{
    &-wrapper {
      top: 0;
      left: 0;
      z-index: 999;
      overflow: hidden;
      user-select: none;
    }

    &-h,
    &-v,
    &-ref-line-v,
    &-ref-line-h,
    &-ref-dot-h,
    &-ref-dot-v {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 999;
      overflow: hidden;
    }

    &-h,
    &-v,
    &-ref-line-v,
    &-ref-line-h,
    &-ref-dot-h,
    &-ref-dot-v {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 999;
      overflow: hidden;
    }

    &-h {
      left: 18px;
      width: 100%;
      height: 18px;
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAAASCAMAAAAuTX21AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAlQTFRFMzMzAAAA////BqjYlAAAACNJREFUeNpiYCAdMDKRCka1jGoBA2JZZGshiaCXFpIBQIABAAplBkCmQpujAAAAAElFTkSuQmCC')
        repeat-x; /* ./image/ruler_h.png */

      opacity: 0.6;
    }

    &-v {
      top: 18px;
      width: 18px;
      height: 100%;
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAAyCAMAAABmvHtTAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAlQTFRFMzMzAAAA////BqjYlAAAACBJREFUeNpiYGBEBwwMTGiAakI0NX7U9aOuHyGuBwgwAH6bBkAR6jkzAAAAAElFTkSuQmCC')
        repeat-y; /* ./image/ruler_v.png */

      opacity: 0.6;
    }

    &-v .n,
    &-h .n {
      position: absolute;
      font: 10px/1 Arial, sans-serif;
      color: #333;
      cursor: default;
    }

    &-v .n {
      left: 3px;
      width: 8px;
      overflow-wrap: break-word;
    }

    &-h .n {
      top: 1px;
    }

    &-ref-line-v,
    &-ref-line-h,
    &-ref-dot-h,
    &-ref-dot-v {
      z-index: 998;
    }

    &-ref-line-h {
      width: 100%;
      height: 3px;
      cursor: n-resize; /* url(./image/cur_move_h.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAABCAMAAADU3h9xAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFSv//AAAAH8VRuAAAAA5JREFUeNpiYIACgAADAAAJAAE0lmO3AAAAAElFTkSuQmCC')
        repeat-x left center; /* ./image/line_h.png */
    }

    &-ref-line-v {
      width: 3px;
      height: 100%;
      _height: 9999px;
      cursor: w-resize; /* url(./image/cur_move_v.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAICAMAAAAPxGVzAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFSv//AAAAH8VRuAAAAA5JREFUeNpiYEAFAAEGAAAQAAGePof9AAAAAElFTkSuQmCC')
        repeat-y center top; /* ./image/line_v.png */
    }

    &-ref-dot-h {
      top: -10px;
      width: 100%;
      height: 3px;
      cursor: n-resize; /* url(./image/cur_move_h.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAMAAABFaP0WAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFf39/////F3PnHQAAAAJ0Uk5T/wDltzBKAAAAEElEQVR42mJgYGRgZAQIMAAADQAExkizYQAAAABJRU5ErkJggg==')
        repeat-x left 1px; /* ./image/line_dot.png */
    }

    &-ref-dot-v {
      left: -10px;
      width: 3px;
      height: 100%;
      _height: 9999px;
      cursor: w-resize; /* url(./image/cur_move_v.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAMAAABFaP0WAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFf39/////F3PnHQAAAAJ0Uk5T/wDltzBKAAAAEElEQVR42mJgYGRgZAQIMAAADQAExkizYQAAAABJRU5ErkJggg==')
        repeat-y 1px top; /* ./image/line_dot.png */
    }

    &-content {
      position: absolute;
      z-index: 997;
    }

    &-content-mask{
      position: absolute;
      z-index: 998;
      width: 100%;
      height: 100%;
      background: transparent;
    }
  }
}
</style>
