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
  <div ref="wrapperRef" :style="wrapperStyle" class="vue-ruler-wrapper" @selectstart.prevent>
    <section v-show="rulerToggle">
      <div ref="horizontalRulerRef" class="vue-ruler-h" @mousedown.stop="horizontalDragRuler"></div>
      <div ref="verticalRulerRef" class="vue-ruler-v" @mousedown.stop="verticalDragRuler"></div>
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
    <div ref="contentRef" class="vue-ruler-content" :style="contentStyle">
      <slot></slot>
    </div>
    <div v-show="isDrag" class="vue-ruler-content-mask"></div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：代码风格，unocss 调整下；DONE：代码风格部分（V0）改成 <script setup>，属性、事件、刻度和辅助线的行为不变；unocss 部分未处理
defineOptions({ name: 'RulerTool' })

const props = defineProps({
  // 规定元素的定位类型
  position: {
    type: String as PropType<'absolute' | 'fixed' | 'relative' | 'static' | 'inherit'>,
    default: 'relative',
    validator: (val: string) =>
      ['absolute', 'fixed', 'relative', 'static', 'inherit'].indexOf(val) !== -1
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
    type: Array as PropType<any[]>,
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
    validator: (val: number) => val % 10 === 0
  }
})
const emit = defineEmits(['update:modelValue', 'update:visible'])

const SIZE = 17 // 标尺宽（高）度，辅助线位置要加上它
const R_KEY_CODE = 82 // 快捷键 R：显示、隐藏标尺

const wrapperRef = ref<HTMLElement>()
const horizontalRulerRef = ref<HTMLElement>()
const verticalRulerRef = ref<HTMLElement>()
const contentRef = ref<HTMLElement>()

const leftTop = ref(18) // 内容左上填充
const windowWidth = ref(0) // 窗口宽度
const windowHeight = ref(0) // 窗口高度
const isDrag = ref(false)
const horizontalDottedLeft = ref(-999) // 水平虚线位置
const verticalDottedTop = ref(-999) // 垂直虚线位置
const rulerToggle = ref(true) // 标尺辅助线显示开关

// 以下不参与渲染
let xScale: { id: number }[] = [] // 水平刻度
let yScale: { id: number }[] = [] // 垂直刻度
let topSpacing = 0 // 标尺与窗口上间距
let leftSpacing = 0 // 标尺与窗口左间距
let dragFlag = '' // 拖动开始标记，可能值 x（从水平标尺开始拖动）、y（从垂直标尺开始拖动）、h、v（拖动已有的线）
let rulerWidth = 0 // 垂直标尺的宽度
let rulerHeight = 0 // 水平标尺的高度
let dragLineId = '' // 被移动线的 ID

const wrapperStyle = computed(() => {
  return {
    width: windowWidth.value + 'px',
    height: windowHeight.value + 'px',
    position: props.position
  }
})

const contentStyle = computed(() => {
  return {
    left: props.contentLayout.left + 'px',
    top: props.contentLayout.top + 'px',
    padding: leftTop.value + 'px 0px 0px ' + leftTop.value + 'px'
  }
})

const lineList = computed(() => {
  let hCount = 0
  let vCount = 0
  return (props.modelValue || []).map((item) => {
    const isH = item.type === 'h'
    return {
      id: `${item.type}_${isH ? hCount++ : vCount++}`,
      type: item.type,
      title: item.site.toFixed(2) + 'px',
      [isH ? 'top' : 'left']: item.site / (props.stepLength / 50) + SIZE
    }
  })
})

watch(
  () => props.visible,
  (visible) => {
    rulerToggle.value = visible
  },
  { immediate: true }
)

const init = () => {
  box()
  scaleCalc()
  renderScale()
}

const windowResize = () => {
  xScale = []
  yScale = []
  init()
}

/** 把刻度数字写进上、左标尺（innerHTML：外部也会重写这两个节点） */
const renderScale = () => {
  const h = horizontalRulerRef.value
  const v = verticalRulerRef.value
  if (h) {
    h.innerHTML = xScale
      .map((item, index) => `<span class="n" style="left: ${index * 50 + 2}px;">${item.id}</span>`)
      .join('')
  }
  if (v) {
    v.innerHTML = yScale
      .map((item, index) => `<span class="n" style="top: ${index * 50 + 2}px;">${item.id}</span>`)
      .join('')
  }
}

const getLineStyle = ({ type, top, left }: { type: string; top?: number; left?: number }) => {
  return type === 'h' ? { top: top + 'px' } : { left: left + 'px' }
}

const handleDragLine = ({ type, id }) => {
  return type === 'h' ? dragHorizontalLine(id) : dragVerticalLine(id)
}

/** 获取窗口宽与高 */
const box = () => {
  if (props.isScaleRevise) {
    // 根据内容部分进行刻度修正
    const content = contentRef.value!
    getCalcRevise(xScale, content.offsetLeft)
    getCalcRevise(yScale, content.offsetTop)
  }
  if (props.parent) {
    const style = window.getComputedStyle(wrapperRef.value!.parentNode as Element, null)
    windowWidth.value = parseInt(style.getPropertyValue('width'), 10)
    windowHeight.value = parseInt(style.getPropertyValue('height'), 10)
  } else {
    windowWidth.value = document.documentElement.clientWidth - leftSpacing
    windowHeight.value = document.documentElement.clientHeight - topSpacing
  }
  rulerWidth = verticalRulerRef.value!.clientWidth
  rulerHeight = horizontalRulerRef.value!.clientHeight
  setSpacing()
}

const setSpacing = () => {
  const h = horizontalRulerRef.value
  const v = verticalRulerRef.value
  if (!h || !v) return
  topSpacing = h.getBoundingClientRect().y
  leftSpacing = v.getBoundingClientRect().x
}

/** 计算刻度 */
const scaleCalc = () => {
  getCalc(xScale, windowWidth.value)
  getCalc(yScale, windowHeight.value)
}

/** 获取刻度方法 */
const getCalc = (array, length) => {
  for (let i = 0; i < (length * props.stepLength) / 50; i += props.stepLength) {
    if (i % props.stepLength === 0) {
      array.push({ id: i })
    }
  }
}

/** 获取矫正刻度方法 */
const getCalcRevise = (array, length) => {
  for (let i = 0; i < length; i += 1) {
    if (i % props.stepLength === 0 && i + props.stepLength <= length) {
      array.push({ id: i })
    }
  }
}

/** 生成一个参考线 */
const newLine = (val) => {
  isDrag.value = true
  dragFlag = val
}

/** 虚线移动 */
const dottedLineMove = (event: MouseEvent) => {
  if (!isDrag.value) return
  setSpacing()
  switch (dragFlag) {
    case 'x':
    case 'h':
      verticalDottedTop.value = event.pageY - topSpacing
      break
    case 'y':
    case 'v':
      horizontalDottedLeft.value = event.pageX - leftSpacing
      break
    default:
      break
  }
}

/** 虚线松开 */
const dottedLineUp = (event: MouseEvent) => {
  setSpacing()
  if (isDrag.value) {
    isDrag.value = false
    const cloneList = JSON.parse(JSON.stringify(props.modelValue || []))
    switch (dragFlag) {
      case 'x':
        cloneList.push({
          type: 'h',
          site: (event.pageY - topSpacing - SIZE) * (props.stepLength / 50)
        })
        emit('update:modelValue', cloneList)
        break
      case 'y':
        cloneList.push({
          type: 'v',
          site: (event.pageX - leftSpacing - SIZE) * (props.stepLength / 50)
        })
        emit('update:modelValue', cloneList)
        break
      case 'h':
        dragCalc(cloneList, event.pageY, topSpacing, rulerHeight, 'h')
        emit('update:modelValue', cloneList)
        break
      case 'v':
        dragCalc(cloneList, event.pageX, leftSpacing, rulerWidth, 'v')
        emit('update:modelValue', cloneList)
        break
      default:
        break
    }
    verticalDottedTop.value = horizontalDottedLeft.value = -10
  }
}

/** 拖动已有的线：拖回标尺区域则移到不可见位置（等于删除），否则更新位置 */
const dragCalc = (list, page, spacing, ruler, type) => {
  let index
  lineList.value.forEach((item, i) => {
    if (item.id === dragLineId) {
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
      site: (page - spacing - SIZE) * (props.stepLength / 50)
    })
  }
}

/** 水平标尺处按下鼠标 */
const horizontalDragRuler = () => {
  newLine('x')
}

/** 垂直标尺处按下鼠标 */
const verticalDragRuler = () => {
  newLine('y')
}

/** 水平线处按下鼠标 */
const dragHorizontalLine = (id) => {
  isDrag.value = true
  dragFlag = 'h'
  dragLineId = id
}

/** 垂直线处按下鼠标 */
const dragVerticalLine = (id) => {
  isDrag.value = true
  dragFlag = 'v'
  dragLineId = id
}

/** 键盘事件：R 键显示、隐藏标尺（在输入框里打字时不触发） */
const keyboard = (event: KeyboardEvent) => {
  if (!props.isHotKey) return
  const target = event.target as HTMLElement | null
  const tag = target && target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable)) return
  if (event.keyCode === R_KEY_CODE) {
    rulerToggle.value = !rulerToggle.value
    emit('update:visible', rulerToggle.value)
    leftTop.value = rulerToggle.value ? 18 : 0
  }
}

onMounted(() => {
  document.addEventListener('mousemove', dottedLineMove, false)
  document.addEventListener('mouseup', dottedLineUp, false)
  document.addEventListener('keyup', keyboard, false)
  init()
  window.addEventListener('resize', windowResize, false)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousemove', dottedLineMove, false)
  document.removeEventListener('mouseup', dottedLineUp, false)
  document.removeEventListener('keyup', keyboard, false)
  window.removeEventListener('resize', windowResize, false)
})
</script>

<style lang="scss">
.aj-dashboard-designer {
  .vue-ruler {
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
      font:
        10px/1 Arial,
        sans-serif;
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

    &-content-mask {
      position: absolute;
      z-index: 998;
      width: 100%;
      height: 100%;
      background: transparent;
    }
  }
}
</style>
