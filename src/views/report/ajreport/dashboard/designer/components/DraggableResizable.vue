<!--
 * @Descripttion: 替代 avue-draggable：可拖动、八向缩放的容器
 *   属性：index、mask、scale、readonly、resize、disabled、lock、step、zIndex、left、top、width、height
 *   事件：focus、blur、move、over、out（载荷 { index, width, height, left, top }，move 为 { index, left, top } 增量）
 *   方法：setActive(bool)、setOverActive(bool)、setLeft、setTop
 *   插槽：default（内容）、menu（带 zIndex、index 的作用域）
 *   行为对齐 @smallwei/avue 的 draggable：按 step 吸附缩放比例；激活态虚线边框、左上角坐标提示和八个缩放手柄；
 *   禁用态移除遮罩；激活后可用方向键微调（需隐藏输入框拿到焦点）。
-->
<template>
  <div
    class="avue-draggable"
    :class="{
      'avue-draggable-active': (active || overActive) && !readonly,
      'avue-draggable-move': moveActive,
      'avue-draggable-click': disabled
    }"
    :style="styleName"
    @mousedown.stop="handleMove"
    @mouseover.stop="handleOver"
    @mouseout.stop="handleOut"
  >
    <input
      ref="input"
      v-model="value"
      class="avue-draggable-focus"
      autocomplete="off"
      @focus="focused = true"
      @blur="focused = false"
    />
    <div ref="wrapper" class="avue-draggable-wrapper">
      <template v-if="(active || overActive || moveActive) && !readonly">
        <div class="avue-draggable-line avue-draggable-line-left" :style="styleLineName"></div>
        <div class="avue-draggable-line avue-draggable-line-top" :style="styleLineName"></div>
        <div class="avue-draggable-line avue-draggable-line-label" :style="styleLabelName">
          {{ baseLeft }},{{ baseTop }}
        </div>
      </template>
      <template v-for="(item, rangeIndex) in rangeList" :key="rangeIndex">
        <div
          v-if="!readonly && active"
          class="avue-draggable-range"
          :class="'avue-draggable-range-' + item.classname"
          :style="[styleRangeName, getRangeStyle(item.classname)]"
          @mousedown.stop="rangeMove($event, item.classname)"
        ></div>
      </template>
      <div v-show="active || overActive" class="avue-draggable-menu" :style="styleMenuName">
        <slot name="menu" :z-index="zIndex" :index="index"></slot>
      </div>
      <div ref="item" class="avue-draggable-item">
        <slot></slot>
      </div>
      <div v-if="!disabled && mask" class="avue-draggable-mask"></div>
    </div>
  </div>
</template>

<script>
// 保留两位小数
// TODO @AI：目前已经有 drag 组件，是不是还需要这个？DONE：需要。宿主 components/Draggable 和依赖里的 vue-draggable-plus 都是列表排序，不能做画布上的自由定位和八向缩放；只有设计器在用，W1 从 support/ 移到 designer/components/，不上移成公共组件
const getFixed = (val = 0, len = 2) => Number(Number(val || 0).toFixed(len))

export default {
  name: 'DraggableResizable',
  props: {
    index: {
      type: [String, Number]
    },
    mask: {
      type: Boolean,
      default: true
    },
    scale: {
      type: Number,
      default: 1
    },
    readonly: {
      type: Boolean,
      default: false
    },
    resize: {
      type: Boolean,
      default: true
    },
    disabled: {
      type: Boolean,
      default: false
    },
    lock: {
      type: Boolean,
      default: false
    },
    step: {
      type: Number,
      default: 1
    },
    zIndex: {
      type: [Number, String],
      default: 1
    },
    left: {
      type: Number,
      default: 0
    },
    top: {
      type: Number,
      default: 0
    },
    width: {
      type: Number
    },
    height: {
      type: Number
    }
  },
  emits: ['focus', 'blur', 'move', 'over', 'out'],
  data() {
    return {
      first: true,
      value: '',
      baseWidth: 0,
      baseHeight: 0,
      baseLeft: 0,
      baseTop: 0,
      moveActive: false,
      overActive: false,
      rangeActive: false,
      active: false,
      focused: false,
      children: null, // 内容区的第一个子元素（DOM，不会被转成响应式）
      docMove: null, // document 上登记的 mousemove / mouseup / keydown 处理函数，卸载时移除
      docUp: null,
      docKeydown: null,
      rangeList: [
        { classname: 'left' },
        { classname: 'right' },
        { classname: 'top' },
        { classname: 'bottom' },
        { classname: 'top-left' },
        { classname: 'top-right' },
        { classname: 'bottom-left' },
        { classname: 'bottom-right' }
      ]
    }
  },
  computed: {
    scaleVal() {
      return this.scale
    },
    styleMenuName() {
      return {
        transformOrigin: '0 0',
        transform: `scale(${this.scaleVal})`
      }
    },
    styleLineName() {
      return {
        borderWidth: this.setPx(this.scaleVal)
      }
    },
    styleRangeName() {
      const calc = 10 * this.scaleVal
      return {
        width: this.setPx(calc),
        height: this.setPx(calc)
      }
    },
    styleLabelName() {
      return {
        fontSize: this.setPx(18 * this.scaleVal)
      }
    },
    styleName() {
      const base = this.active
        ? Object.assign({ zIndex: 9999 }, this.styleLineName)
        : { zIndex: this.zIndex }
      return Object.assign(base, {
        top: this.setPx(this.baseTop),
        left: this.setPx(this.baseLeft),
        width: this.setPx(this.baseWidth),
        height: this.setPx(this.baseHeight)
      })
    }
  },
  watch: {
    active(val) {
      if (val) {
        this.bindKeydown()
      } else {
        this.unbindKeydown()
      }
    },
    width(val) {
      this.baseWidth = getFixed(val) || (this.children && this.children.offsetWidth) || 0
    },
    height(val) {
      this.baseHeight = getFixed(val) || (this.children && this.children.offsetHeight) || 0
    },
    left(val) {
      this.baseLeft = getFixed(val)
    },
    top(val) {
      this.baseTop = getFixed(val)
    },
    baseWidth(val) {
      if (this.$refs.wrapper) {
        this.$refs.wrapper.style.width = this.setPx(val)
      }
      if (this.resize && this.children && this.children.style) {
        this.children.style.width = this.setPx(val)
      }
    },
    baseHeight(val) {
      if (this.$refs.wrapper) {
        this.$refs.wrapper.style.height = this.setPx(val)
      }
      if (this.resize && this.children && this.children.style) {
        this.children.style.height = this.setPx(val)
      }
    },
    baseLeft(n, o) {
      if (this.first) return
      this.setMove(n - o, 0)
    },
    baseTop(n, o) {
      if (this.first) return
      this.setMove(0, n - o)
    }
  },
  mounted() {
    this.init()
  },
  beforeUnmount() {
    this.removeDocumentListeners()
    this.unbindKeydown()
  },
  methods: {
    setPx(val) {
      return val + 'px'
    },
    init() {
      // 内容区的第一个子元素：缩放时同步它的宽高
      this.children = this.$refs.item.firstElementChild || this.$refs.item.firstChild
      const child = this.children || {}
      this.baseWidth = getFixed(this.width) || child.offsetWidth || 0
      this.baseHeight = getFixed(this.height) || child.offsetHeight || 0
      this.baseLeft = getFixed(this.left)
      this.baseTop = getFixed(this.top)
      this.$nextTick(() => {
        this.first = false
      })
    },
    setMove(left, top) {
      this.$emit('move', {
        index: this.index,
        left,
        top
      })
    },
    setLeft(left) {
      this.baseLeft = left
    },
    setTop(top) {
      this.baseTop = top
    },
    getRangeStyle(position) {
      const calc = (10 * this.scaleVal) / 2
      const result = {}
      position.split('-').forEach((ele) => {
        result[ele] = this.setPx(-calc)
      })
      return result
    },
    setOverActive(val) {
      this.overActive = val
    },
    setActive(val) {
      this.active = val
    },
    // 八向缩放：按 step 吸附（step 为设计台缩放比例的倒数）
    rangeMove(e, position) {
      if (this.disabled || this.lock) return
      // 移动的方向
      let x, y
      // 移动的位置（是否要同步移动 left、top）
      let xp, yp
      // 移动的正负
      let xc, yc
      this.rangeActive = true
      this.handleMouseDown()
      let disX = e.clientX
      let disY = e.clientY
      this.setDocumentMove((ev) => {
        this.moveActive = true
        if (position === 'right') {
          x = true
          y = false
        } else if (position === 'left') {
          x = true
          xp = true
          xc = true
          y = false
        } else if (position === 'top') {
          x = false
          y = true
          yp = true
          yc = true
        } else if (position === 'bottom') {
          x = false
          y = true
        } else if (position === 'bottom-right') {
          x = true
          y = true
        } else if (position === 'bottom-left') {
          x = true
          y = true
          xp = true
          xc = true
        } else if (position === 'top-right') {
          x = true
          y = true
          yp = true
          yc = true
        } else if (position === 'top-left') {
          x = true
          y = true
          xp = true
          xc = true
          yp = true
          yc = true
        }
        const left = ev.clientX - disX
        const top = ev.clientY - disY
        disX = ev.clientX
        disY = ev.clientY
        if (x) {
          let calc = left * this.step
          if (xc) calc = -calc
          if (xp) this.baseLeft = getFixed(this.baseLeft - calc)
          this.baseWidth = getFixed(this.baseWidth + calc)
        }
        if (y) {
          let calc = top * this.step
          if (yc) calc = -calc
          if (yp) this.baseTop = getFixed(this.baseTop - calc)
          this.baseHeight = getFixed(this.baseHeight + calc)
        }
      })
      this.handleClear()
    },
    handleOut() {
      this.overActive = false
      this.$emit('out', this.getPayload())
    },
    handleOver() {
      if (this.disabled) return
      this.overActive = true
      this.$emit('over', this.getPayload())
    },
    // 拖动
    handleMove(e) {
      if (this.disabled || this.lock) return
      setTimeout(() => {
        if (this.$refs.input) this.$refs.input.focus()
      })
      this.active = true
      this.handleMouseDown()
      let disX = e.clientX
      let disY = e.clientY
      this.setDocumentMove((ev) => {
        const left = ev.clientX - disX
        const top = ev.clientY - disY
        disX = ev.clientX
        disY = ev.clientY
        this.baseLeft = getFixed(this.baseLeft + left * this.step)
        this.baseTop = getFixed(this.baseTop + top * this.step)
      })
      this.handleClear()
    },
    // 在 document 上登记 mousemove（同一时刻只有一个，与源的 document.onmousemove 一致）
    setDocumentMove(handler) {
      this.removeDocumentListeners()
      this.docMove = handler
      document.addEventListener('mousemove', this.docMove)
    },
    handleClear() {
      this.docUp = () => {
        this.removeDocumentListeners()
        this.handleMouseUp()
      }
      document.addEventListener('mouseup', this.docUp)
    },
    removeDocumentListeners() {
      if (this.docMove) {
        document.removeEventListener('mousemove', this.docMove)
        this.docMove = null
      }
      if (this.docUp) {
        document.removeEventListener('mouseup', this.docUp)
        this.docUp = null
      }
    },
    // 激活后用方向键微调位置
    bindKeydown() {
      this.unbindKeydown()
      this.docKeydown = (event) => {
        if (!this.focused) return
        const step = 1 * this.step
        const code = event.keyCode
        if (code === 38) {
          this.baseTop = getFixed(this.baseTop - step) // 上
        } else if (code === 37) {
          this.baseLeft = getFixed(this.baseLeft - step) // 左
        } else if (code === 40) {
          this.baseTop = getFixed(this.baseTop + step) // 下
        } else if (code === 39) {
          this.baseLeft = getFixed(this.baseLeft + step) // 右
        } else {
          return
        }
        event.stopPropagation()
        event.preventDefault()
        this.$emit('blur', this.getPayload())
      }
      document.addEventListener('keydown', this.docKeydown)
    },
    unbindKeydown() {
      if (this.docKeydown) {
        document.removeEventListener('keydown', this.docKeydown)
        this.docKeydown = null
      }
    },
    getPayload() {
      return {
        index: this.index,
        width: this.baseWidth,
        height: this.baseHeight,
        left: this.baseLeft,
        top: this.baseTop
      }
    },
    handleMouseDown() {
      this.moveActive = true
      this.$emit('focus', this.getPayload())
    },
    handleMouseUp() {
      this.moveActive = false
      this.rangeActive = false
      this.$emit('blur', this.getPayload())
    }
  }
}
</script>

<style scoped lang="scss">
.avue-draggable {
  position: absolute;
  padding: 0;
  cursor: move;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.avue-draggable-focus {
  position: absolute !important;
  top: 0;
  left: 0;
  z-index: -1024;
  opacity: 0;
}

.avue-draggable-mask {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  border: 0;
}

.avue-draggable-active {
  cursor: move;
  background-color: rgb(115 170 229 / 50%);
  border: 1px dashed #09f;
}

.avue-draggable-move {
  background-color: rgb(115 170 229 / 50%);
  opacity: 0.6;
}

.avue-draggable-click {
  cursor: pointer;
}

.avue-draggable-line-left {
  position: absolute;
  top: 0;
  width: 10000px;
  height: 0;
  border-top: 1px dashed #09f;
  transform: translateX(-100%);
}

.avue-draggable-line-top {
  position: absolute;
  left: 0;
  width: 0;
  height: 10000px;
  border-left: 1px dashed #09f;
  transform: translateY(-100%);
}

.avue-draggable-line-label {
  position: absolute;
  top: -5px;
  left: -8px;
  padding: 5px;
  font-size: 18px;
  color: #09f;
  white-space: nowrap;
  cursor: move;
  transform: translate(-100%, -100%);
}

.avue-draggable-menu {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 9999;
  font-size: 25px;
  color: #fff;
  cursor: pointer;
  background-color: #409eff;
}

.avue-draggable-range {
  position: absolute;
  z-index: 9999;
  width: 10px;
  height: 10px;
  background-color: #09f;
  border-radius: 100%;
}

.avue-draggable-range-left,
.avue-draggable-range-right {
  top: 50%;
  transform: translateY(-50%);
}

.avue-draggable-range-left:hover,
.avue-draggable-range-right:hover {
  cursor: ew-resize;
}

.avue-draggable-range-left {
  left: -6px;
}

.avue-draggable-range-right {
  right: -6px;
}

.avue-draggable-range-top,
.avue-draggable-range-bottom {
  left: 50%;
  transform: translateX(-50%);
}

.avue-draggable-range-top:hover,
.avue-draggable-range-bottom:hover {
  cursor: ns-resize;
}

.avue-draggable-range-top {
  top: -6px;
}

.avue-draggable-range-bottom {
  bottom: -6px;
}

.avue-draggable-range-top-left:hover,
.avue-draggable-range-bottom-right:hover {
  cursor: nwse-resize;
}

.avue-draggable-range-top-right:hover,
.avue-draggable-range-bottom-left:hover {
  cursor: nesw-resize;
}

.avue-draggable-range-top-right {
  top: -6px;
  right: -6px;
}

.avue-draggable-range-top-left {
  top: -6px;
  left: -6px;
}

.avue-draggable-range-bottom-right {
  right: -6px;
  bottom: -6px;
}

.avue-draggable-range-bottom-left {
  bottom: -6px;
  left: -6px;
}
</style>
