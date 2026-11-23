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

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>；属性、可视行数、两种滚动效果、悬停暂停和卸载清理不变
// TODO @AI：uncoss
defineOptions({ name: 'RollList' })

const props = defineProps({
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
})

const list = ref<HTMLElement>()
const index = ref(0) // 当前页序号
const offset = ref(0) // 当前 translateY 的像素偏移（正数，向上）
const animating = ref(true)
const hover = ref(false)
let timer: ReturnType<typeof setInterval> | null = null
let snapTimer: ReturnType<typeof setTimeout> | null = null

const vis = computed(() => Number(props.options.vis) || 1)
const step = computed(() => Number(props.options.scroll) || 1)
const interTime = computed(() => Number(props.options.interTime) || 2500)
const delayTime = computed(() => {
  const raw = props.options.delayTime
  const t = Number(raw)
  return raw === undefined || raw === null || raw === '' || !(t >= 0) ? 500 : t
})
const isLoop = computed(() => props.options.effect === 'topLoop')
const canRoll = computed(() => !!props.options.autoPlay && props.count > vis.value)
const bdStyle = computed(() => ({
  height: `calc(${Math.min(props.count || 1, vis.value)} * ${props.rowHeight})`
}))
const ulStyle = computed(() => ({
  transform: `translateY(${-offset.value}px)`,
  transition: animating.value ? `transform ${delayTime.value}ms ease` : 'none'
}))

const stop = () => {
  if (timer) clearInterval(timer)
  if (snapTimer) clearTimeout(snapTimer)
  timer = null
  snapTimer = null
}

// 滚动到第 pos 个 li 的位置
const moveTo = (pos: number) => {
  const li = list.value && (list.value.children[pos] as HTMLElement | undefined)
  animating.value = true
  offset.value = li ? li.offsetTop : 0
}

const snapToStart = async () => {
  animating.value = false
  offset.value = 0
  index.value = 0
  await nextTick()
  // 读取布局以强制刷新样式，避免恢复 transition 时把“跳回”也做成动画
  if (list.value) list.value.getBoundingClientRect()
  animating.value = true
}

const tick = () => {
  if (hover.value) return // 鼠标悬停时暂停（同 superslide 的默认行为）
  const n = props.count
  if (isLoop.value) {
    index.value += 1
    let pos = index.value * step.value
    if (pos >= n) pos = n // 第 n 个 li 是第 0 行的副本，滚到这里视觉上与开头一致
    moveTo(pos)
    if (pos === n) {
      // 动画结束后无动画地跳回开头，实现无缝循环
      if (snapTimer) clearTimeout(snapTimer)
      snapTimer = setTimeout(snapToStart, delayTime.value)
    }
  } else {
    const maxPos = n - vis.value
    const pages = Math.ceil(maxPos / step.value) + 1
    index.value = (index.value + 1) % pages
    moveTo(Math.min(index.value * step.value, maxPos))
  }
}

const start = () => {
  stop()
  if (!canRoll.value) return
  timer = setInterval(tick, interTime.value)
}

onMounted(() => {
  start()
})
onBeforeUnmount(() => {
  stop()
})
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
