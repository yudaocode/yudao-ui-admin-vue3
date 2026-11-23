<!--
  替代 vue-superslide（Vue 2 专用）在 widgetTable 里的“表体无缝滚动”用法。
  父组件在默认插槽里渲染 <li> 列表：原列表，loop 效果时再追加前 vis 行的副本；
  本组件负责可视窗口（vis 行高）和 transform 动画，卸载时清理定时器。
  支持的 options（与 widgetTable 传入的一致）：
    autoPlay  是否自动播放（isRoll）
    effect    top（上滚动，到底后回到开头）/ topLoop（上循环滚动，无缝）
    interTime 每次滚动的间隔毫秒，默认 2500
    delayTime 每次滚动动画的时长毫秒，默认 500
    scroll    每次滚动的行数，默认 1
    vis       可视行数，默认 1
-->
<template>
  <div class="roll-box" @mouseenter="hover = true" @mouseleave="hover = false">
    <slot name="head"></slot>
    <div class="bd" :style="bdStyle">
      <ul ref="list" class="infoList" :style="ulStyle">
        <slot></slot>
      </ul>
    </div>
  </div>
</template>

<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
export default {
  name: 'RollList',
  props: {
    options: {
      type: Object,
      default: () => ({})
    },
    // 原始列表行数（不含 loop 追加的副本）
    count: {
      type: Number,
      default: 0
    },
    // 单行高度（CSS 值，如 50px）
    rowHeight: {
      type: String,
      default: '50px'
    }
  },
  data() {
    return {
      index: 0, // 当前页序号
      offset: 0, // 当前 translateY 的像素偏移（正数，向上）
      animating: true,
      hover: false,
      timer: null,
      snapTimer: null
    }
  },
  computed: {
    vis() {
      return Number(this.options.vis) || 1
    },
    step() {
      return Number(this.options.scroll) || 1
    },
    interTime() {
      return Number(this.options.interTime) || 2500
    },
    delayTime() {
      const raw = this.options.delayTime
      const t = Number(raw)
      return raw === undefined || raw === null || raw === '' || !(t >= 0) ? 500 : t
    },
    isLoop() {
      return this.options.effect === 'topLoop'
    },
    canRoll() {
      return !!this.options.autoPlay && this.count > this.vis
    },
    bdStyle() {
      return {
        height: `calc(${Math.min(this.count || 1, this.vis)} * ${this.rowHeight})`
      }
    },
    ulStyle() {
      return {
        transform: `translateY(${-this.offset}px)`,
        transition: this.animating ? `transform ${this.delayTime}ms ease` : 'none'
      }
    }
  },
  mounted() {
    this.start()
  },
  beforeUnmount() {
    this.stop()
  },
  methods: {
    start() {
      this.stop()
      if (!this.canRoll) return
      this.timer = setInterval(this.tick, this.interTime)
    },
    stop() {
      clearInterval(this.timer)
      clearTimeout(this.snapTimer)
      this.timer = null
      this.snapTimer = null
    },
    // 滚动到第 pos 个 li 的位置
    moveTo(pos) {
      const list = this.$refs.list
      const li = list && list.children[pos]
      this.animating = true
      this.offset = li ? li.offsetTop : 0
    },
    tick() {
      if (this.hover) return // 鼠标悬停时暂停（同 superslide 的默认行为）
      const n = this.count
      if (this.isLoop) {
        this.index += 1
        let pos = this.index * this.step
        if (pos >= n) pos = n // 第 n 个 li 是第 0 行的副本，滚到这里视觉上与开头一致
        this.moveTo(pos)
        if (pos === n) {
          // 动画结束后无动画地跳回开头，实现无缝循环
          clearTimeout(this.snapTimer)
          this.snapTimer = setTimeout(this.snapToStart, this.delayTime)
        }
      } else {
        const maxPos = n - this.vis
        const pages = Math.ceil(maxPos / this.step) + 1
        this.index = (this.index + 1) % pages
        this.moveTo(Math.min(this.index * this.step, maxPos))
      }
    },
    async snapToStart() {
      this.animating = false
      this.offset = 0
      this.index = 0
      await this.$nextTick()
      // 读取布局以强制刷新样式，避免恢复 transition 时把“跳回”也做成动画
      if (this.$refs.list) this.$refs.list.getBoundingClientRect()
      this.animating = true
    }
  }
}
</script>

<style scoped lang="scss">
.roll-box {
  position: relative;
  overflow: hidden;
}

.bd {
  position: relative;
  width: 100%;
  overflow: hidden;
}

.infoList {
  padding: 0;
  margin: 0;
  list-style: none;
}
</style>
