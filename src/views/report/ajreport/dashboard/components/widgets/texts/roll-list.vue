<!--
  表格组件 widgetTable 的表体滚动：父组件在默认插槽里渲染 <li> 列表（上循环时末尾追加前 vis 行的副本，下循环时开头加上最后 vis 行的副本），
  本组件负责可视窗口（vis 行高）和 transform 动画，卸载时清理定时器。
  options（widgetTable 传入）：
    autoPlay  是否自动播放（isRoll）
    effect    top（上滚动，到底后回到开头）/ topLoop（上循环滚动，无缝）/
              bottom（下滚动：从最后几行开始向下滚，滚到开头后回到最后几行）/ bottomLoop（下循环滚动：从第一行开始，上一行从顶部进入，无缝）/
              smooth（连续平滑滚动：逐帧上移，末尾同上循环有前 vis 行的副本，滚到副本时无缝接回开头）
    interTime 每次滚动的间隔毫秒，默认 2500
    delayTime 每次滚动动画的时长毫秒，默认 500
    scroll    每次滚动的行数，默认 1
    speed     连续平滑滚动的速度（像素/秒），默认 30；平滑滚动不用 interTime、delayTime、scroll
    vis       可视行数，默认 1
    idleEnd   行数不超过可视行数（不滚动）时，仍按滚动间隔发出 end；默认不发
    pauseOnHover 鼠标悬停时暂停，默认 true（旧大屏没有该项同此）；false 时悬停照常滚动
    fillShort 连续平滑滚动时行数不足一屏也滚动：父组件按行循环补足（见 widgetTable rollList），窗口固定 vis 行高；默认 false 同原来不滚动
  暂停与继续：悬停（pauseOnHover）、标签页切到后台（document.hidden）、父组件调用 pause() 时真实暂停——
    平滑滚动取消 requestAnimationFrame，继续时从当前偏移、以新的时间起点接着滚，不补暂停期间的距离；
    其余方式在暂停期间跳过间隔里的这一步。根元素 data-roll-state 为 running / paused / idle，便于检查
  事件 end：滚完一轮（循环滚动回到起点、上/下滚动显示过最后/最前几行之后），父组件据此在一轮结束时刷新或翻页
-->
<script lang="ts" setup>
defineOptions({ name: 'RollList' })

const props = withDefaults(
  defineProps<{
    options?: Record<string, any>
    // 原始列表行数（不含 loop 追加的副本）
    count?: number
    // 单行高度（CSS 值，如 50px）
    rowHeight?: string
  }>(),
  {
    options: () => ({}),
    count: 0,
    rowHeight: '50px'
  }
)

const emit = defineEmits<{ end: [] }>()

const list = ref<HTMLElement>()
const index = ref(0) // 当前页序号
const offset = ref(0) // 当前 translateY 的像素偏移（正数，向上）
const animating = ref(true)
const hover = ref(false)
const pageHidden = ref(typeof document !== 'undefined' && document.hidden)
const manualPaused = ref(false) // 父组件调用 pause()、resume()
let timer: ReturnType<typeof setInterval> | null = null
let snapTimer: ReturnType<typeof setTimeout> | null = null
let frame: number | null = null // 连续平滑滚动的 requestAnimationFrame

const vis = computed(() => Number(props.options.vis) || 1)
const step = computed(() => Number(props.options.scroll) || 1)
const interTime = computed(() => Number(props.options.interTime) || 2500)
const delayTime = computed(() => {
  const raw = props.options.delayTime
  const t = Number(raw)
  return raw === undefined || raw === null || raw === '' || !(t >= 0) ? 500 : t
})
const isLoop = computed(
  () => props.options.effect === 'topLoop' || props.options.effect === 'bottomLoop'
)
const isSmooth = computed(() => props.options.effect === 'smooth')
const speed = computed(() => {
  const value = Number(props.options.speed)
  return value > 0 ? value : 30
})
// 下滚动、下循环滚动：内容向下移动，上面的行从顶部进入
const isDown = computed(
  () => props.options.effect === 'bottom' || props.options.effect === 'bottomLoop'
)
let downPos = 0 // 下滚动、下循环滚动时窗口顶端的 li 序号
// 下循环滚动：上次发出 end 以来（或开始以来）滚过的行数，满 count 行即每一行都经过了窗口，才算滚完一轮
let downMoved = 0
const fillShort = computed(
  () => isSmooth.value && !!props.options.fillShort && props.count > 0 && props.count <= vis.value
) // 平滑滚动且行数不足一屏时补足滚动（见 options.fillShort）
const canRoll = computed(
  () => !!props.options.autoPlay && (props.count > vis.value || fillShort.value)
)
const paused = computed(
  () =>
    (props.options.pauseOnHover !== false && hover.value) || pageHidden.value || manualPaused.value
) // 是否暂停：悬停（可关）、标签页在后台、父组件暂停
const rollState = computed(() =>
  canRoll.value || idleEnd.value ? (paused.value ? 'paused' : 'running') : 'idle'
)
// 不滚动时仍按间隔发 end（见 options.idleEnd）：行数少于可视行数时一轮就是停留一个间隔
const idleEnd = computed(
  () => !!props.options.autoPlay && !!props.options.idleEnd && !canRoll.value && props.count > 0
)
const bdStyle = computed(() => ({
  height: `calc(${fillShort.value ? vis.value : Math.min(props.count || 1, vis.value)} * ${props.rowHeight})`
}))
const ulStyle = computed(() =>
  isSmooth.value
    ? { transform: `translate3d(0, ${-offset.value}px, 0)`, willChange: 'transform' }
    : {
        transform: `translateY(${-offset.value}px)`,
        transition: animating.value ? `transform ${delayTime.value}ms ease` : 'none'
      }
)

/** 停止滚动 */
function stop() {
  if (timer) {
    clearInterval(timer)
  }
  if (snapTimer) {
    clearTimeout(snapTimer)
  }
  if (frame !== null) {
    cancelAnimationFrame(frame)
  }
  timer = null
  snapTimer = null
  frame = null
}

/**
 * 连续平滑滚动：每帧按速度和实际经过的时间上移（单帧最多按 100ms 算，主线程卡顿后不跳一大段）；
 * 移到第 n 个 li（第 0 行的副本）的位置时减去这一段高度，画面不变、接回开头，并发出 end。
 * 暂停时（见 paused）取消帧回调，继续时重新调用，从当前偏移、以新的时间起点接着滚
 */
function startSmooth() {
  if (frame !== null) {
    cancelAnimationFrame(frame)
  }
  frame = null
  if (paused.value) {
    return
  }
  let last = performance.now()
  const step = (now: number) => {
    const elapsed = Math.min(Math.max(now - last, 0), 100)
    last = now
    const n = props.count
    const seam = (list.value?.children[n] as HTMLElement | undefined)?.offsetTop || 0
    let next = offset.value + (speed.value * elapsed) / 1000
    if (seam > 0 && next >= seam) {
      next -= seam
      emit('end')
    }
    offset.value = next
    frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

/** 暂停、继续：平滑滚动停止、恢复帧回调；其余方式由 tick 按 paused 跳过 */
watch(paused, (value) => {
  if (!isSmooth.value || !running) {
    return
  }
  if (value) {
    if (frame !== null) {
      cancelAnimationFrame(frame)
    }
    frame = null
  } else {
    startSmooth()
  }
})

/** 记录页面是否在后台 */
function handleVisibility() {
  pageHidden.value = document.hidden
}

/** 父组件暂停滚动（如外部控制），与悬停、后台暂停叠加 */
function pause() {
  manualPaused.value = true
}

/** 父组件继续滚动；仍在悬停或后台时等它们结束 */
function resume() {
  manualPaused.value = false
}

/** 滚动到第 pos 个 li 的位置 */
function moveTo(pos: number) {
  const li = list.value && (list.value.children[pos] as HTMLElement | undefined)
  animating.value = true
  offset.value = li ? li.offsetTop : 0
}

/** 无动画回到开头 */
async function snapToStart() {
  animating.value = false
  offset.value = 0
  index.value = 0
  await nextTick()
  // 读取布局以强制刷新样式，避免恢复 transition 时把“跳回”也做成动画
  if (list.value) {
    list.value.getBoundingClientRect()
  }
  animating.value = true
}

/**
 * 本步动画结束（delayTime 后）再做接缝跳转 jump，done 时发 end。
 * 等待期间 snapTimer 非空，tick 跳过（不推进、不重排），滚动间隔短于动画时长时接缝和 end 也不会被下一步取消；
 * 等待中 stop（卸载）后不再发 end
 */
function afterAnimation(jump: (() => Promise<void>) | null, done: boolean) {
  const id = setTimeout(async () => {
    if (jump) {
      await jump()
    }
    if (snapTimer !== id) {
      return
    }
    snapTimer = null
    if (done) {
      emit('end')
    }
  }, delayTime.value)
  snapTimer = id
}

/** 无动画地把窗口顶端放到第 pos 个 li */
async function jumpTo(pos: number) {
  animating.value = false
  downPos = pos
  const li = list.value && (list.value.children[pos] as HTMLElement | undefined)
  offset.value = li ? li.offsetTop : 0
  await nextTick()
  if (list.value) {
    list.value.getBoundingClientRect()
  }
  animating.value = true
}

/**
 * 起始位置：下循环滚动时开头有最后 vis 行的副本（行数多于可视行数时父组件才加），窗口从第一行（第 vis 个 li）开始；
 * 下滚动且会滚动时从最后几行开始；其余从顶端开始
 */
function startPos() {
  const n = props.count
  if (isDown.value && isLoop.value && n > vis.value) {
    return vis.value
  }
  if (isDown.value && !isLoop.value && canRoll.value) {
    return n - vis.value
  }
  return 0
}

/** 下滚动、下循环滚动的一步 */
function tickDown() {
  const n = props.count
  if (isLoop.value) {
    const prev = downPos
    downPos = Math.max(0, downPos - step.value)
    moveTo(downPos)
    // 起始窗口是前 vis 行，第一次到环缝时只经过了最后 vis 行，中间的行还没出现过：
    // 不按环缝、按滚过的行数判断，满 count 行（回到起始的前 vis 行）才发 end
    downMoved += prev - downPos
    const seam = downPos === 0
    const done = downMoved >= n
    if (done) {
      downMoved -= n
    }
    // 开头的副本与最后 vis 行相同：动画结束后无动画地跳到对应的原行，实现无缝循环
    if (seam || done) {
      afterAnimation(seam ? () => jumpTo(n) : null, done)
    }
  } else if (downPos === 0) {
    emit('end') // 最前几行已显示过一个间隔，这一轮结束，回到最后几行
    downPos = n - vis.value
    moveTo(downPos)
  } else {
    downPos = Math.max(0, downPos - step.value)
    moveTo(downPos)
  }
}

/** 滚动一步 */
function tick() {
  if (paused.value || snapTimer) {
    return // 暂停时（悬停、后台、父组件暂停）跳过这一步；接缝跳转、滚完 end 等本步动画结束（见 afterAnimation）
  }
  const n = props.count
  if (isDown.value) {
    tickDown()
  } else if (isLoop.value) {
    index.value += 1
    let pos = index.value * step.value
    if (pos >= n) {
      pos = n // 第 n 个 li 是第 0 行的副本，滚到这里视觉上与开头一致
    }
    moveTo(pos)
    // 动画结束后无动画地跳回开头，实现无缝循环；回到开头即滚完一轮
    if (pos === n) {
      afterAnimation(snapToStart, true)
    }
  } else {
    const maxPos = n - vis.value
    const pages = Math.ceil(maxPos / step.value) + 1
    if (index.value === pages - 1) {
      emit('end') // 最后几行已显示过一个间隔，这一轮结束；之后照常回到开头
    }
    index.value = (index.value + 1) % pages
    moveTo(Math.min(index.value * step.value, maxPos))
  }
}

let running = false // 已开始滚动（平滑滚动暂停后据此继续）

/** 开始滚动 */
function start() {
  stop()
  if (idleEnd.value) {
    timer = setInterval(() => !paused.value && emit('end'), interTime.value)
    return
  }
  if (!canRoll.value) {
    return
  }
  running = true
  if (isSmooth.value) {
    startSmooth()
    return
  }
  timer = setInterval(tick, interTime.value)
}

/** 初始化 */
onMounted(async () => {
  document.addEventListener('visibilitychange', handleVisibility)
  const pos = startPos()
  if (pos) {
    await nextTick()
    await jumpTo(pos)
  }
  start()
})

/** 卸载 */
onBeforeUnmount(() => {
  running = false
  document.removeEventListener('visibilitychange', handleVisibility)
  stop()
})

defineExpose({ pause, resume })
</script>

<template>
  <div
    class="relative overflow-hidden"
    :data-roll-state="rollState"
    @mouseenter="hover = true"
    @mouseleave="hover = false"
  >
    <slot name="head"></slot>
    <div class="relative w-full overflow-hidden" :style="bdStyle">
      <ul ref="list" class="m-0 list-none p-0" :style="ulStyle">
        <slot></slot>
      </ul>
    </div>
  </div>
</template>
