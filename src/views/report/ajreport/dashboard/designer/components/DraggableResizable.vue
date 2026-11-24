<!--
 * @Descripttion: 替代 avue-draggable：可拖动、八向缩放的容器
 *   属性：index、mask、scale、readonly、resize、disabled、lock、step、zIndex、left、top、width、height
 *   事件：focus、blur、move、over、out（载荷 { index, width, height, left, top }，move 为 { index, left, top } 增量）
 *   对外方法（defineExpose）：setActive(bool)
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
      ref="inputRef"
      v-model="value"
      class="avue-draggable-focus"
      autocomplete="off"
      @focus="focused = true"
      @blur="focused = false"
    />
    <div ref="wrapperRef" class="avue-draggable-wrapper">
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
      <div ref="itemRef" class="avue-draggable-item">
        <slot></slot>
      </div>
      <div v-if="!disabled && mask" class="avue-draggable-mask"></div>
    </div>
  </div>
</template>

<script lang="ts" setup>
// 保留两位小数
const getFixed = (val: number | string = 0, len = 2) => Number(Number(val || 0).toFixed(len))

/** 发给父组件的位置载荷 */
export interface DraggablePayload {
  index?: number | string
  width: number
  height: number
  left: number
  top: number
}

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
let children: HTMLElement | null = null // 内容区的第一个子元素：缩放时同步它的宽高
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

const setPx = (val: number) => val + 'px'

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
    baseWidth.value = getFixed(val) || (children && children.offsetWidth) || 0
  }
)
watch(
  () => props.height,
  (val) => {
    baseHeight.value = getFixed(val) || (children && children.offsetHeight) || 0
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
  if (props.resize && children && children.style) {
    children.style.width = setPx(val)
  }
})
watch(baseHeight, (val) => {
  if (wrapperRef.value) {
    wrapperRef.value.style.height = setPx(val)
  }
  if (props.resize && children && children.style) {
    children.style.height = setPx(val)
  }
})
watch(baseLeft, (n, o) => {
  if (first) return
  setMove(n - o, 0)
})
watch(baseTop, (n, o) => {
  if (first) return
  setMove(0, n - o)
})

onMounted(() => {
  init()
})
onBeforeUnmount(() => {
  removeDocumentListeners()
  unbindKeydown()
})

const init = () => {
  // 内容区的第一个子元素：缩放时同步它的宽高
  const item = itemRef.value!
  children = (item.firstElementChild || item.firstChild) as HTMLElement | null
  const child: { offsetWidth?: number; offsetHeight?: number } = children || {}
  baseWidth.value = getFixed(props.width) || child.offsetWidth || 0
  baseHeight.value = getFixed(props.height) || child.offsetHeight || 0
  baseLeft.value = getFixed(props.left)
  baseTop.value = getFixed(props.top)
  nextTick(() => {
    first = false
  })
}
const setMove = (left: number, top: number) => {
  emit('move', {
    index: props.index,
    left,
    top
  })
}
const getRangeStyle = (position: string) => {
  const calc = (10 * scaleVal.value) / 2
  const result: Record<string, string> = {}
  position.split('-').forEach((ele) => {
    result[ele] = setPx(-calc)
  })
  return result
}
const setActive = (val: boolean) => {
  active.value = val
}
// 八向缩放：按 step 吸附（step 为设计台缩放比例的倒数）
const rangeMove = (e: MouseEvent, position: string) => {
  if (props.disabled || props.lock) return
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
      if (xc) calc = -calc
      if (xp) baseLeft.value = getFixed(baseLeft.value - calc)
      baseWidth.value = getFixed(baseWidth.value + calc)
    }
    if (y) {
      let calc = top * props.step
      if (yc) calc = -calc
      if (yp) baseTop.value = getFixed(baseTop.value - calc)
      baseHeight.value = getFixed(baseHeight.value + calc)
    }
  })
  handleClear()
}
const handleOut = () => {
  overActive.value = false
  emit('out', getPayload())
}
const handleOver = () => {
  if (props.disabled) return
  overActive.value = true
  emit('over', getPayload())
}
// 拖动
const handleMove = (e: MouseEvent) => {
  if (props.disabled || props.lock) return
  setTimeout(() => {
    if (inputRef.value) inputRef.value.focus()
  })
  active.value = true
  handleMouseDown()
  let disX = e.clientX
  let disY = e.clientY
  setDocumentMove((ev) => {
    const left = ev.clientX - disX
    const top = ev.clientY - disY
    disX = ev.clientX
    disY = ev.clientY
    baseLeft.value = getFixed(baseLeft.value + left * props.step)
    baseTop.value = getFixed(baseTop.value + top * props.step)
  })
  handleClear()
}
// 在 document 上登记 mousemove（同一时刻只有一个，与源的 document.onmousemove 一致）
const setDocumentMove = (handler: (ev: MouseEvent) => void) => {
  removeDocumentListeners()
  docMove = handler
  document.addEventListener('mousemove', docMove)
}
const handleClear = () => {
  docUp = () => {
    removeDocumentListeners()
    handleMouseUp()
  }
  document.addEventListener('mouseup', docUp)
}
const removeDocumentListeners = () => {
  if (docMove) {
    document.removeEventListener('mousemove', docMove)
    docMove = null
  }
  if (docUp) {
    document.removeEventListener('mouseup', docUp)
    docUp = null
  }
}
// 激活后用方向键微调位置
const bindKeydown = () => {
  unbindKeydown()
  docKeydown = (event) => {
    if (!focused.value) return
    const step = 1 * props.step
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
const unbindKeydown = () => {
  if (docKeydown) {
    document.removeEventListener('keydown', docKeydown)
    docKeydown = null
  }
}
const getPayload = (): DraggablePayload => ({
  index: props.index,
  width: baseWidth.value,
  height: baseHeight.value,
  left: baseLeft.value,
  top: baseTop.value
})
const handleMouseDown = () => {
  moveActive.value = true
  emit('focus', getPayload())
}
const handleMouseUp = () => {
  moveActive.value = false
  rangeActive.value = false
  emit('blur', getPayload())
}

defineExpose({ setActive })
// TODO @AI：unocss？
// TODO @AI：方法之间，是不是缺少空行？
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
