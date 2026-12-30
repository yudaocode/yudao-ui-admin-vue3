<script lang="ts" setup>
import {
  SLIDER_IMAGE_COUNT,
  SLIDER_DEFAULT_IMAGES,
  SLIDER_DEFAULT_INTERVAL
} from '@/views/report/ajreport/dashboard/components/widgets/texts/slider-defaults'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { toTrustedImageUrl } from './image-url'

defineOptions({ name: 'WidgetSlider' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

const list = ref<HTMLElement>()
const pos = ref(0) // 当前 ul 的位置（循环时 pos === slides.length 表示末尾的第 0 张副本）
const animating = ref(true)
const hover = ref(false)
let timer: ReturnType<typeof setInterval> | null = null
let snapTimer: ReturnType<typeof setTimeout> | undefined

const setup = computed(() => (props.value && props.value.setup) || {})
const position = computed(() => (props.value && props.value.position) || {})
// 动态数据的图片：每行映射字段的值，只保留可信地址（见 image-url.ts），按数据集顺序
const dynamicSlides = ref<string[]>([])
const { registerLinkageTarget, setOptionsData } = useFlowChartData(props, (rows) => {
  dynamicSlides.value = rows
    .map((row: any) => toTrustedImageUrl(row && row.value))
    .filter((src) => src)
})
const slides = computed(() => {
  if (dynamicSlides.value.length) {
    return dynamicSlides.value
  }
  const result: string[] = []
  for (let i = 1; i <= SLIDER_IMAGE_COUNT; i++) {
    const src = setup.value['image' + i]
    if (typeof src === 'string' && src.trim()) {
      result.push(src.trim())
    }
  }
  return result.length ? result : SLIDER_DEFAULT_IMAGES
}) // 图片列表：动态数据有可用地址时用它；否则按槽位顺序取非空地址，全部为空时回退到本地默认图
const slidesKey = computed(() => slides.value.join('|'))
const isVertical = computed(() => setup.value.tabDirection === 'vertical')
const selectorMode = computed(() => {
  const mode = setup.value.tabSelector
  return mode === 'dot' || mode === 'none' ? mode : 'number'
})
const interTime = computed(() => {
  const t = Number(setup.value.tabTime)
  return Number.isFinite(t) && t > 0 ? Math.max(500, t) : SLIDER_DEFAULT_INTERVAL
}) // 自动切换间隔（毫秒），最小 500
const delayTime = computed(() => Math.min(500, interTime.value / 2)) // 切换动画时长（毫秒）
const isLoop = true // 固定循环轮播
const boxStyle = computed(() => {
  const p = position.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    left: (Number(p.left) || 0) + 'px',
    top: (Number(p.top) || 0) + 'px',
    width: (Number(p.width) || 450) + 'px',
    height: (Number(p.height) || 230) + 'px',
    display: setup.value.hideLayer ? 'none' : 'block'
  }
})
const renderSlides = computed(() =>
  isLoop && slides.value.length > 1 ? slides.value.concat(slides.value[0]) : slides.value
) // 循环时末尾追加第 0 张的副本，滚到副本后无动画跳回开头，实现无缝循环
const current = computed(() => (slides.value.length ? pos.value % slides.value.length : 0))
const ulStyle = computed(() => {
  const count = renderSlides.value.length || 1
  const transition = animating.value ? `transform ${delayTime.value}ms ease` : 'none'
  if (isVertical.value) {
    return {
      width: '100%',
      height: `${count * 100}%`,
      flexDirection: 'column' as const,
      transform: `translateY(${(-pos.value * 100) / count}%)`,
      transition
    }
  }
  return {
    width: `${count * 100}%`,
    height: '100%',
    transform: `translateX(${(-pos.value * 100) / count}%)`,
    transition
  }
})
const liStyle = computed(() => {
  const size = `${100 / (renderSlides.value.length || 1)}%`
  return isVertical.value ? { width: '100%', height: size } : { width: size, height: '100%' }
})

/** 停止自动轮播 */
function stopAuto() {
  if (timer) {
    clearInterval(timer)
  }
  timer = null
}

/** 开始自动轮播 */
function startAuto() {
  stopAuto()
  if (slides.value.length < 2) {
    return
  }
  timer = setInterval(() => {
    if (!hover.value) {
      next()
    }
  }, interTime.value)
}

/** 无动画地跳到某个位置 */
async function jump(target: number) {
  animating.value = false
  pos.value = target
  await nextTick()
  // 读取布局以强制刷新样式，避免恢复 transition 时把“跳转”也做成动画
  if (list.value) {
    list.value.getBoundingClientRect()
  }
  animating.value = true
}

/** 滚动到指定位置 */
function go(target: number) {
  clearTimeout(snapTimer)
  animating.value = true
  pos.value = target
  // 滚到了末尾的副本：动画结束后无动画地跳回第 0 张
  if (isLoop && target >= slides.value.length) {
    snapTimer = setTimeout(() => jump(0), delayTime.value)
  }
}

/** 回到第一张并重新开始轮播 */
async function reset() {
  stopAuto()
  clearTimeout(snapTimer)
  await jump(0)
  startAuto()
}

/** 切换到下一张 */
function next() {
  const n = slides.value.length
  if (n < 2) {
    return
  }
  if (isLoop) {
    if (pos.value >= n) {
      return // 正在滚向副本，等待跳回
    }
    go(pos.value + 1)
  } else {
    go((pos.value + 1) % n)
  }
}

/** 切换到上一张 */
async function prev() {
  const n = slides.value.length
  if (n < 2) {
    return
  }
  if (pos.value <= 0) {
    if (isLoop) {
      await jump(n) // 先无动画跳到末尾副本，再向前滚到最后一张
      go(n - 1)
    } else {
      go(n - 1)
    }
  } else {
    go(pos.value - 1)
  }
}

/** 切换到指定的一张 */
function goTo(index: number) {
  return go(index)
}

/** 配置变化（图片列表、方向、轮播时间）：回到第一张并按新参数重新计时 */
watch(slidesKey, () => reset())
watch(isVertical, () => reset())
watch(interTime, () => startAuto())

setOptionsData()

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
  startAuto()
})

/** 卸载 */
onBeforeUnmount(() => {
  stopAuto()
  clearTimeout(snapTimer)
})
</script>

<template>
  <!-- 图片轮播：选择器（数字 / 圆点）、左右切换按钮、自动播放、循环；图片来自配置的槽位或数据集，方向、选择器、轮播时间来自配置 -->
  <div
    class="slideBox relative overflow-hidden"
    :style="boxStyle"
    @mouseenter="hover = true"
    @mouseleave="hover = false"
  >
    <div class="relative z-0 h-full">
      <ul ref="list" class="m-0 flex list-none p-0" :style="ulStyle">
        <li v-for="(src, index) in renderSlides" :key="index" class="flex-none" :style="liStyle">
          <img :src="src" alt="" draggable="false" class="block h-full w-full object-cover" />
        </li>
      </ul>
    </div>
    <!-- 选择器（数字 15px 方块 / 圆点 10px / 不显示）：当前页红底白字 -->
    <div
      v-if="selectorMode !== 'none'"
      class="absolute bottom-5px right-5px z-1 overflow-hidden"
      :class="selectorMode === 'dot' ? 'h-10px' : 'h-15px'"
    >
      <ul class="float-left overflow-hidden">
        <li
          v-for="(_src, index) in slides"
          :key="index"
          class="float-left !mr-2px cursor-pointer text-center leading-14px"
          :class="[
            selectorMode === 'dot' ? 'h-10px w-10px rounded-[50%]' : 'h-15px w-15px',
            current === index ? 'bg-[#f00] text-white' : 'bg-white'
          ]"
          @click="goTo(index)"
        >
          <template v-if="selectorMode === 'number'">{{ index + 1 }}</template>
        </li>
      </ul>
    </div>
    <a class="prev" :class="{ vertical: isVertical }" href="#" @click.prevent="prev"></a>
    <a class="next" :class="{ vertical: isVertical }" href="#" @click.prevent="next"></a>
  </div>
</template>

<style scoped lang="scss">
/* 前后切换按钮：base64 雪碧图，按 background-position 取左右箭头；垂直轮播时旋转并改到上下居中，作为一组保留在样式里 */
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
</style>
