<!--
 * @Descripttion: 可拖动、八向缩放的组件容器（avue-draggable* 类名是设计器里定位组件外框的钩子）
 *   属性：index、mask、scale、readonly、resize、disabled、lock、step、zIndex、left、top、width、height、snap、externalMove
 *   事件：focus、blur、move、over、out（载荷 { index, width, height, left, top }，move 为 { index, left, top } 增量）
 *   对外方法（defineExpose）：setActive(bool)、focusKeyboard()
 *   插槽：default（内容）、menu（带 zIndex、index 的作用域）
 *   按 step 吸附缩放比例；激活态虚线边框、左上角坐标提示和八个缩放手柄；
 *   禁用态移除遮罩；激活后可用方向键微调（需隐藏输入框拿到焦点）。
-->
<script lang="ts" setup>
/** 保留两位小数 */
function getFixed(val: number | string = 0, len = 2) {
  return Number(Number(val || 0).toFixed(len))
}

/** 发给父组件的位置载荷 */
export interface DraggablePayload {
  index?: number | string
  width: number
  height: number
  left: number
  top: number
}

/** 拖动吸附：传入未吸附的位置，返回吸附后的 left、top */
export type DraggableSnap = (rect: DraggablePayload) => { left: number; top: number }

defineOptions({ name: 'DraggableResizable' })

const props = withDefaults(
  defineProps<{
    index?: number | string
    mask?: boolean
    scale?: number
    readonly?: boolean
    resize?: boolean
    disabled?: boolean
    lock?: boolean
    step?: number
    zIndex?: number | string
    left?: number
    top?: number
    width?: number
    height?: number
    snap?: DraggableSnap // 拖动（不含缩放、方向键）时的吸附；不传时按原样跟随鼠标
    externalMove?: boolean // 拖动由外部整体处理（设计器的整组拖动）：按下时自己不移动、不发 focus、blur；缩放手柄照常
  }>(),
  {
    mask: true,
    scale: 1,
    readonly: false,
    resize: true,
    disabled: false,
    lock: false,
    step: 1,
    zIndex: 1,
    left: 0,
    top: 0
  }
)

const emit = defineEmits<{
  focus: [payload: DraggablePayload]
  blur: [payload: DraggablePayload]
  move: [payload: { index?: number | string; left: number; top: number }]
  over: [payload: DraggablePayload]
  out: [payload: DraggablePayload]
}>()

const inputRef = ref<HTMLInputElement>()
const wrapperRef = ref<HTMLElement>()
const itemRef = ref<HTMLElement>()

let first = true // 初始化完成前（mounted 后的下一轮）baseLeft、baseTop 的变化不发 move
const value = ref('') // 隐藏输入框的值：只为拿到焦点后响应方向键
const baseWidth = ref(0)
const baseHeight = ref(0)
const baseLeft = ref(0)
const baseTop = ref(0)
const moveActive = ref(false)
const overActive = ref(false)
const rangeActive = ref(false)
const active = ref(false)
const focused = ref(false)
/**
 * 内容区的第一个子元素：缩放时同步它的宽高。用时再取，不在挂载时缓存：
 * 按需加载的组件（统计图族等，见 registry.ts）挂载时还只是占位注释，加载完成后才有元素
 */
function getChild() {
  return (itemRef.value?.firstElementChild as HTMLElement | null) || null
}

// document 上登记的 mousemove / mouseup / keydown 处理函数，卸载时移除
let docMove: ((ev: MouseEvent) => void) | null = null
let docUp: (() => void) | null = null
let docKeydown: ((event: KeyboardEvent) => void) | null = null
const rangeList = [
  { classname: 'left' },
  { classname: 'right' },
  { classname: 'top' },
  { classname: 'bottom' },
  { classname: 'top-left' },
  { classname: 'top-right' },
  { classname: 'bottom-left' },
  { classname: 'bottom-right' }
]

function setPx(val: number) {
  return val + 'px'
}

const scaleVal = computed(() => props.scale)
const styleMenuName = computed(() => ({
  transformOrigin: '0 0',
  transform: `scale(${scaleVal.value})`
}))
const styleLineName = computed(() => ({
  borderWidth: setPx(scaleVal.value)
}))
const styleRangeName = computed(() => {
  const calc = 10 * scaleVal.value
  return {
    width: setPx(calc),
    height: setPx(calc)
  }
})
const styleLabelName = computed(() => ({
  fontSize: setPx(18 * scaleVal.value)
}))
const styleName = computed(() => {
  const base = active.value
    ? Object.assign({ zIndex: 9999 }, styleLineName.value)
    : { zIndex: props.zIndex }
  return Object.assign(base, {
    top: setPx(baseTop.value),
    left: setPx(baseLeft.value),
    width: setPx(baseWidth.value),
    height: setPx(baseHeight.value)
  })
})

watch(active, (val) => {
  if (val) {
    bindKeydown()
  } else {
    unbindKeydown()
  }
})

watch(
  () => props.width,
  (val) => {
    baseWidth.value = getFixed(val) || getChild()?.offsetWidth || 0
  }
)

watch(
  () => props.height,
  (val) => {
    baseHeight.value = getFixed(val) || getChild()?.offsetHeight || 0
  }
)

watch(
  () => props.left,
  (val) => {
    baseLeft.value = getFixed(val)
  }
)

watch(
  () => props.top,
  (val) => {
    baseTop.value = getFixed(val)
  }
)

watch(baseWidth, (val) => {
  if (wrapperRef.value) {
    wrapperRef.value.style.width = setPx(val)
  }
  const child = getChild()
  if (props.resize && child) {
    child.style.width = setPx(val)
  }
})

watch(baseHeight, (val) => {
  if (wrapperRef.value) {
    wrapperRef.value.style.height = setPx(val)
  }
  const child = getChild()
  if (props.resize && child) {
    child.style.height = setPx(val)
  }
})

watch(baseLeft, (n, o) => {
  if (first) {
    return
  }
  setMove(n - o, 0)
})

watch(baseTop, (n, o) => {
  if (first) {
    return
  }
  setMove(0, n - o)
})

/** 初始化：初始位置、尺寸（未配置宽高时取内容区第一个子元素的尺寸） */
function init() {
  const child: { offsetWidth?: number; offsetHeight?: number } = getChild() || {}
  baseWidth.value = getFixed(props.width) || child.offsetWidth || 0
  baseHeight.value = getFixed(props.height) || child.offsetHeight || 0
  baseLeft.value = getFixed(props.left)
  baseTop.value = getFixed(props.top)
  nextTick(() => {
    first = false
  })
}

/** 发出位移增量 */
function setMove(left: number, top: number) {
  emit('move', {
    index: props.index,
    left,
    top
  })
}

/** 缩放手柄的偏移，随设计台缩放比例变化 */
function getRangeStyle(position: string) {
  const calc = (10 * scaleVal.value) / 2
  const result: Record<string, string> = {}
  position.split('-').forEach((ele) => {
    result[ele] = setPx(-calc)
  })
  return result
}

/** 设置激活状态：父组件选中、取消选中时调用 */
function setActive(val: boolean) {
  active.value = val
}

/**
 * 让隐藏输入框拿到焦点，激活后即可用方向键微调：不经鼠标按下而选中时调用（如复制后定位到新组件）。
 * 锁定、整组拖动的不处理，与鼠标按下时一致
 */
function focusKeyboard() {
  if (props.disabled || props.lock || props.externalMove) {
    return
  }
  inputRef.value?.focus()
}

/** 八向缩放：按 step 吸附（step 为设计台缩放比例的倒数） */
function rangeMove(e: MouseEvent, position: string) {
  if (props.disabled || props.lock) {
    return
  }
  // 移动的方向
  let x, y
  // 移动的位置（是否要同步移动 left、top）
  let xp, yp
  // 移动的正负
  let xc, yc
  rangeActive.value = true
  handleMouseDown()
  let disX = e.clientX
  let disY = e.clientY
  setDocumentMove((ev) => {
    moveActive.value = true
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
      let calc = left * props.step
      if (xc) {
        calc = -calc
      }
      if (xp) {
        baseLeft.value = getFixed(baseLeft.value - calc)
      }
      baseWidth.value = getFixed(baseWidth.value + calc)
    }
    if (y) {
      let calc = top * props.step
      if (yc) {
        calc = -calc
      }
      if (yp) {
        baseTop.value = getFixed(baseTop.value - calc)
      }
      baseHeight.value = getFixed(baseHeight.value + calc)
    }
  })
  handleClear()
}

/** 鼠标移出组件 */
function handleOut() {
  overActive.value = false
  emit('out', getPayload())
}

/** 鼠标移入组件 */
function handleOver() {
  if (props.disabled) {
    return
  }
  overActive.value = true
  emit('over', getPayload())
}

/** 拖动：按 step 换算位移；传了 snap 时再按它吸附 */
function handleMove(e: MouseEvent) {
  if (props.disabled || props.lock || props.externalMove) {
    return
  }
  setTimeout(() => {
    if (inputRef.value) {
      inputRef.value.focus()
    }
  })
  active.value = true
  handleMouseDown()
  // 鼠标位置按相对画布（父元素）计算：拖动中滚动了画布容器时，组件仍落在鼠标下
  const parent = (e.currentTarget as HTMLElement | null)?.parentElement
  const toParent = (ev: MouseEvent) => {
    const rect = parent?.getBoundingClientRect()
    return {
      x: ev.clientX - (rect?.left ?? 0),
      y: ev.clientY - (rect?.top ?? 0)
    }
  }
  let { x: disX, y: disY } = toParent(e)
  const snap = props.snap
  // 吸附时按未吸附的位置累计鼠标位移：离开吸附范围后组件回到鼠标位置，不会卡在参考线上
  let rawLeft = baseLeft.value
  let rawTop = baseTop.value
  setDocumentMove((ev) => {
    const point = toParent(ev)
    const left = point.x - disX
    const top = point.y - disY
    disX = point.x
    disY = point.y
    if (!snap) {
      baseLeft.value = getFixed(baseLeft.value + left * props.step)
      baseTop.value = getFixed(baseTop.value + top * props.step)
      return
    }
    rawLeft += left * props.step
    rawTop += top * props.step
    const snapped = snap({
      index: props.index,
      width: baseWidth.value,
      height: baseHeight.value,
      left: rawLeft,
      top: rawTop
    })
    baseLeft.value = getFixed(snapped.left)
    baseTop.value = getFixed(snapped.top)
  })
  handleClear()
}

/** 在 document 上登记 mousemove，同一时刻只保留一个 */
function setDocumentMove(handler: (ev: MouseEvent) => void) {
  removeDocumentListeners()
  docMove = (ev: MouseEvent) => {
    // 在窗口外松开、没收到 mouseup：回到页面时左键已松开，按已松手结束，不再跟随鼠标（同整组拖动）
    if ((ev.buttons & 1) === 0 && docUp) {
      docUp()
      return
    }
    handler(ev)
  }
  document.addEventListener('mousemove', docMove)
}

/** 鼠标松开时移除 document 上的监听，结束拖动或缩放 */
function handleClear() {
  docUp = () => {
    removeDocumentListeners()
    handleMouseUp()
  }
  document.addEventListener('mouseup', docUp)
}

/** 移除拖动时绑定的鼠标监听 */
function removeDocumentListeners() {
  if (docMove) {
    document.removeEventListener('mousemove', docMove)
    docMove = null
  }
  if (docUp) {
    document.removeEventListener('mouseup', docUp)
    docUp = null
  }
}

/**
 * 激活后用方向键微调位置；隐藏输入框拿到焦点时才响应。
 * 每次移动 1 个画布像素，不乘 step：step 是鼠标位移的换算比例，乘上后不同缩放档位下步长不同、还会出现小数坐标。
 * 锁定（disabled、lock）的不响应，与鼠标拖动一致：选中后再锁定（⌘/Ctrl + L）时仍是激活、有焦点的状态，要在这里拦下
 */
function bindKeydown() {
  unbindKeydown()
  docKeydown = (event) => {
    if (!focused.value || props.disabled || props.lock) {
      return
    }
    const step = 1
    const code = event.keyCode
    if (code === 38) {
      baseTop.value = getFixed(baseTop.value - step) // 上
    } else if (code === 37) {
      baseLeft.value = getFixed(baseLeft.value - step) // 左
    } else if (code === 40) {
      baseTop.value = getFixed(baseTop.value + step) // 下
    } else if (code === 39) {
      baseLeft.value = getFixed(baseLeft.value + step) // 右
    } else {
      return
    }
    event.stopPropagation()
    event.preventDefault()
    emit('blur', getPayload())
  }
  document.addEventListener('keydown', docKeydown)
}

/** 移除键盘监听 */
function unbindKeydown() {
  if (docKeydown) {
    document.removeEventListener('keydown', docKeydown)
    docKeydown = null
  }
}

/** 当前组件的位置和尺寸 */
function getPayload(): DraggablePayload {
  return {
    index: props.index,
    width: baseWidth.value,
    height: baseHeight.value,
    left: baseLeft.value,
    top: baseTop.value
  }
}

/** 开始拖动或缩放：通知父组件 focus */
function handleMouseDown() {
  moveActive.value = true
  emit('focus', getPayload())
}

/** 结束拖动或缩放：通知父组件 blur */
function handleMouseUp() {
  moveActive.value = false
  rangeActive.value = false
  emit('blur', getPayload())
}

/** 初始化 */
onMounted(init)

/** 卸载 */
onBeforeUnmount(() => {
  removeDocumentListeners()
  unbindKeydown()
})

defineExpose({ setActive, focusKeyboard })
</script>

<template>
  <div
    class="avue-draggable absolute cursor-move select-none p-0 [-webkit-tap-highlight-color:transparent]"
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
      ref="inputRef"
      v-model="value"
      class="avue-draggable-focus left-0 top-0 -z-1024 !absolute opacity-0"
      autocomplete="off"
      @focus="focused = true"
      @blur="focused = false"
    />
    <div ref="wrapperRef" class="avue-draggable-wrapper">
      <template v-if="(active || overActive || moveActive) && !readonly">
        <div
          class="avue-draggable-line avue-draggable-line-left absolute top-0 h-0 w-10000px border-t border-t-[#09f] border-t-dashed -translate-x-full"
          :style="styleLineName"
        ></div>
        <div
          class="avue-draggable-line avue-draggable-line-top absolute left-0 h-10000px w-0 border-l border-l-[#09f] border-l-dashed -translate-y-full"
          :style="styleLineName"
        ></div>
        <div
          class="avue-draggable-line avue-draggable-line-label absolute -left-8px -top-5px cursor-move whitespace-nowrap p-5px text-18px text-[#09f] -translate-x-full -translate-y-full"
          :style="styleLabelName"
        >
          {{ baseLeft }},{{ baseTop }}
        </div>
      </template>
      <template v-for="(item, rangeIndex) in rangeList" :key="rangeIndex">
        <div
          v-if="!readonly && active"
          class="avue-draggable-range absolute z-9999 h-10px w-10px rounded-full bg-[#09f]"
          :class="'avue-draggable-range-' + item.classname"
          :style="[styleRangeName, getRangeStyle(item.classname)]"
          @mousedown.stop="rangeMove($event, item.classname)"
        ></div>
      </template>
      <div
        v-show="active || overActive"
        class="avue-draggable-menu absolute left-0 top-0 z-9999 cursor-pointer bg-[#409eff] text-25px text-white"
        :style="styleMenuName"
      >
        <slot name="menu" :z-index="zIndex" :index="index"></slot>
      </div>
      <div ref="itemRef" class="avue-draggable-item">
        <slot></slot>
      </div>
      <div
        v-if="!disabled && mask"
        class="avue-draggable-mask absolute inset-0 z-1 h-full w-full border-0"
      ></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 状态类（激活、拖动、禁用）和按方向拼出的缩放手柄类 */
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
