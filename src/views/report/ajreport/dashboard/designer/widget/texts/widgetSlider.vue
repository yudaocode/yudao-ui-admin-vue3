<template>
  <!-- 替代 vue-superslide 的本地小实现：外观同源（数字指示器、左右切换按钮、自动播放、左循环），图片/方向/选择器/轮播时间来自配置 -->
  <div class="slideBox" :style="boxStyle" @mouseenter="hover = true" @mouseleave="hover = false">
    <!-- slides -->
    <div class="bd">
      <ul ref="list" class="slideList" :style="ulStyle">
        <li v-for="(src, index) in renderSlides" :key="index" :style="liStyle">
          <img :src="src" alt="" draggable="false" />
        </li>
      </ul>
    </div>
    <!-- titCell：选择器（数字 / 圆点 / 不显示） -->
    <div v-if="selectorMode !== 'none'" class="hd" :class="'hd-' + selectorMode">
      <ul>
        <li
          v-for="(src, index) in slides"
          :key="index"
          :class="current === index ? 'on' : ''"
          @click="goTo(index)"
        >
          <template v-if="selectorMode === 'number'">{{ index + 1 }}</template>
        </li>
      </ul>
    </div>
    <!-- prev / next -->
    <a class="prev" :class="{ vertical: isVertical }" href="#" @click.prevent="prev"></a>
    <a class="next" :class="{ vertical: isVertical }" href="#" @click.prevent="next"></a>
  </div>
</template>
<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import {
  SLIDER_IMAGE_COUNT,
  SLIDER_DEFAULT_IMAGES,
  SLIDER_DEFAULT_INTERVAL
} from '@/views/report/ajreport/dashboard/designer/tools/configure/texts/widget-slider'

export default {
  name: 'WidgetSlider',
  components: {},
  props: {
    value: Object,
    ispreview: Boolean
  },
  data() {
    return {
      pos: 0, // 当前 ul 的位置（循环时 pos === slides.length 表示末尾的第 0 张副本）
      animating: true,
      hover: false,
      timer: null,
      snapTimer: null
    }
  },
  computed: {
    setup() {
      return (this.value && this.value.setup) || {}
    },
    position() {
      return (this.value && this.value.position) || {}
    },
    // 图片列表：按槽位顺序取非空地址；全部为空时回退到本地默认图
    slides() {
      const list = []
      for (let i = 1; i <= SLIDER_IMAGE_COUNT; i++) {
        const src = this.setup['image' + i]
        if (typeof src === 'string' && src.trim()) list.push(src.trim())
      }
      return list.length ? list : SLIDER_DEFAULT_IMAGES
    },
    slidesKey() {
      return this.slides.join('|')
    },
    isVertical() {
      return this.setup.tabDirection === 'vertical'
    },
    selectorMode() {
      const mode = this.setup.tabSelector
      return mode === 'dot' || mode === 'none' ? mode : 'number'
    },
    // 自动切换间隔（毫秒），最小 500
    interTime() {
      const t = Number(this.setup.tabTime)
      return Number.isFinite(t) && t > 0 ? Math.max(500, t) : SLIDER_DEFAULT_INTERVAL
    },
    // 切换动画时长（毫秒）
    delayTime() {
      return Math.min(500, this.interTime / 2)
    },
    isLoop() {
      return true // 源的 effect: leftLoop，垂直时为 topLoop
    },
    boxStyle() {
      const p = this.position
      return {
        position: this.ispreview ? 'absolute' : 'static',
        left: (Number(p.left) || 0) + 'px',
        top: (Number(p.top) || 0) + 'px',
        width: (Number(p.width) || 450) + 'px',
        height: (Number(p.height) || 230) + 'px',
        display: this.setup.hideLayer ? 'none' : 'block'
      }
    },
    // 循环时末尾追加第 0 张的副本，滚到副本后无动画跳回开头，实现无缝循环
    renderSlides() {
      return this.isLoop && this.slides.length > 1
        ? this.slides.concat(this.slides[0])
        : this.slides
    },
    current() {
      return this.slides.length ? this.pos % this.slides.length : 0
    },
    ulStyle() {
      const count = this.renderSlides.length || 1
      const transition = this.animating ? `transform ${this.delayTime}ms ease` : 'none'
      if (this.isVertical) {
        return {
          width: '100%',
          height: `${count * 100}%`,
          flexDirection: 'column',
          transform: `translateY(${(-this.pos * 100) / count}%)`,
          transition
        }
      }
      return {
        width: `${count * 100}%`,
        height: '100%',
        transform: `translateX(${(-this.pos * 100) / count}%)`,
        transition
      }
    },
    liStyle() {
      const size = `${100 / (this.renderSlides.length || 1)}%`
      return this.isVertical ? { width: '100%', height: size } : { width: size, height: '100%' }
    }
  },
  watch: {
    // 配置变化（图片列表、方向、轮播时间）：回到第一张并按新参数重新计时
    slidesKey() {
      this.reset()
    },
    isVertical() {
      this.reset()
    },
    interTime() {
      this.startAuto()
    }
  },
  mounted() {
    this.startAuto()
  },
  beforeUnmount() {
    this.stopAuto()
    clearTimeout(this.snapTimer)
  },
  methods: {
    startAuto() {
      this.stopAuto()
      if (this.slides.length < 2) return
      this.timer = setInterval(() => {
        if (!this.hover) this.next()
      }, this.interTime)
    },
    stopAuto() {
      clearInterval(this.timer)
      this.timer = null
    },
    async reset() {
      this.stopAuto()
      clearTimeout(this.snapTimer)
      await this.jump(0)
      this.startAuto()
    },
    go(pos) {
      clearTimeout(this.snapTimer)
      this.animating = true
      this.pos = pos
      // 滚到了末尾的副本：动画结束后无动画地跳回第 0 张
      if (this.isLoop && pos >= this.slides.length) {
        this.snapTimer = setTimeout(() => this.jump(0), this.delayTime)
      }
    },
    // 无动画地跳到某个位置
    async jump(pos) {
      this.animating = false
      this.pos = pos
      await this.$nextTick()
      // 读取布局以强制刷新样式，避免恢复 transition 时把“跳转”也做成动画
      if (this.$refs.list) this.$refs.list.getBoundingClientRect()
      this.animating = true
    },
    next() {
      const n = this.slides.length
      if (n < 2) return
      if (this.isLoop) {
        if (this.pos >= n) return // 正在滚向副本，等待跳回
        this.go(this.pos + 1)
      } else {
        this.go((this.pos + 1) % n)
      }
    },
    async prev() {
      const n = this.slides.length
      if (n < 2) return
      if (this.pos <= 0) {
        if (this.isLoop) {
          await this.jump(n) // 先无动画跳到末尾副本，再向前滚到最后一张
          this.go(n - 1)
        } else {
          this.go(n - 1)
        }
      } else {
        this.go(this.pos - 1)
      }
    },
    goTo(index) {
      this.go(index)
    }
  }
}
</script>

<style scoped lang="scss">
.slideBox {
  position: relative;
  overflow: hidden; /* 宽高、位置由配置的坐标决定（见 boxStyle），默认 450x230 */
}

.slideBox .hd {
  position: absolute;
  right: 5px;
  bottom: 5px;
  z-index: 1;
  height: 15px;
  overflow: hidden;
}

.slideBox .hd ul {
  float: left;
  overflow: hidden;
  zoom: 1;
}

.slideBox .hd ul li {
  float: left;
  width: 15px;
  height: 15px;
  margin-right: 2px;
  line-height: 14px;
  text-align: center;
  cursor: pointer;
  background: #fff;
}

.slideBox .hd ul li.on {
  color: #fff;
  background: #f00;
}

/* 选择器：圆点 */
.slideBox .hd.hd-dot {
  height: 10px;
}

.slideBox .hd.hd-dot ul li {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.slideBox .bd {
  position: relative;
  z-index: 0;
  height: 100%;
}

.slideBox .bd li {
  vertical-align: middle;
  zoom: 1;
}

.slideBox .slideList {
  display: flex;
  padding: 0;
  margin: 0;
  list-style: none;
}

.slideBox .slideList li {
  flex: none;
}

.slideBox .bd img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 下面是前/后按钮代码，如果不需要删除即可 */
.slideBox .prev,
.slideBox .next {
  position: absolute;
  top: 50%;
  left: 3%;
  display: block;
  width: 32px;
  height: 40px;
  margin-top: -25px;
  background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOsAAAAgCAMAAADE+3+QAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMy1jMDExIDY2LjE0NTY2MSwgMjAxMi8wMi8wNi0xNDo1NjoyNyAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RSZWY9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZVJlZiMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIENTNiAoV2luZG93cykiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6MkYyNjE4RUVDRjgxMTFFMjk1ODhDQkIzNDg3MjdGNUEiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6MkYyNjE4RUZDRjgxMTFFMjk1ODhDQkIzNDg3MjdGNUEiPiA8eG1wTU06RGVyaXZlZEZyb20gc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmlpZDoyRjI2MThFQ0NGODExMUUyOTU4OENCQjM0ODcyN0Y1QSIgc3RSZWY6ZG9jdW1lbnRJRD0ieG1wLmRpZDoyRjI2MThFRENGODExMUUyOTU4OENCQjM0ODcyN0Y1QSIvPiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/PmLDzTcAAAAJUExURcHBwf///////wCiYf4AAAADdFJOU///ANfKDUEAAACjSURBVHja5JnRDUQhDMNM9h/6STfCgeKPsIBjhGgpnHPy7wLyYLUicC5IPJGtJfi5ngsSL1Q7AYgsW8QTV7YJJ6psFU1M2S6YiLJlLPFk21CiydaRaOT+7mKxhYOERDcuCBy+cheiJHBqHEYGqZzPug6d4aG7aajmDPUSQz3iUO8/9KYbeqsPzWCGZmtDM9OhWfjSH8fY31UuSMkT2UqET4ABAHo9NyVXKF5RAAAAAElFTkSuQmCC') -110px
    5px no-repeat;
  opacity: 0.5;
}

.slideBox .next {
  right: 3%;
  left: auto;
  background-position: 8px 5px;
}

.slideBox .prev:hover,
.slideBox .next:hover {
  opacity: 1;
}

/* 垂直轮播：箭头转 90 度，上一张在顶部中间、下一张在底部中间 */
.slideBox .prev.vertical,
.slideBox .next.vertical {
  left: 50%;
  margin-top: 0;
  margin-left: -16px;
  transform: rotate(90deg);
}

.slideBox .prev.vertical {
  top: 3%;
}

.slideBox .next.vertical {
  top: auto;
  right: auto;
  bottom: 3%;
}

.slideBox .prevStop {
  display: none;
}

.slideBox .nextStop {
  display: none;
}
</style>
