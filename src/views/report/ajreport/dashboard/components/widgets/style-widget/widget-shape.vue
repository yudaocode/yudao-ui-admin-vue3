<!--
  基础图形（上游 I4LRQA）：矩形、圆形（椭圆）、直线、箭头，线型实线 / 虚线 / 点线，填充色、线条色可配置。
  SVG 按组件像素尺寸画（viewBox 同宽高），拉伸组件时线宽、虚线间隔不变形；直线、箭头沿组件水平中线，用「角度」旋转
-->
<script lang="ts" setup>
defineOptions({ name: 'WidgetShape' })

const props = withDefaults(
  defineProps<{
    value?: Record<string, any>
    ispreview?: boolean
    widgetIndex?: number
  }>(),
  {
    widgetIndex: 0
  }
)

const SHAPE_TYPES = ['rect', 'circle', 'line', 'arrow'] // 图形类型：rect 矩形、circle 圆形、line 直线、arrow 箭头；未知值按矩形
const DASH = { solid: undefined, dashed: [4, 3], dotted: [1, 2] } // 线型对应的 stroke-dasharray（按线宽的倍数）

/** 转成不小于 min 的数字，否则取 fallback */
function toNumber(value: unknown, fallback: number, min = 0) {
  const n = Number(value)
  return Number.isFinite(n) && n >= min ? n : fallback
}

const size = computed(() => ({
  width: toNumber(props.value!.position.width, 200, 1),
  height: toNumber(props.value!.position.height, 120, 1)
}))

const shape = computed(() => {
  const setup = props.value!.setup || {}
  const type = SHAPE_TYPES.includes(setup.shapeType) ? setup.shapeType : 'rect'
  const isLine = type === 'line' || type === 'arrow'
  return {
    type,
    // 直线、箭头没有填充；矩形、圆形的填充色可设为透明（只要边框）
    fill: isLine ? 'none' : setup.fillColor || 'transparent',
    stroke: setup.strokeColor || '#00BAFF',
    strokeWidth: toNumber(setup.strokeWidth, 2),
    lineStyle: setup.lineStyle in DASH ? setup.lineStyle : 'solid',
    radius: type === 'rect' ? toNumber(setup.borderRadius, 0) : 0,
    rotate: toNumber(setup.rotate, 0, -360),
    arrowBoth: !!setup.arrowBoth
  }
})

const inset = computed(() => shape.value.strokeWidth / 2) // 线条在图形内侧画满：边框不被裁掉一半
const arrowSize = 4
const lineStart = computed(() =>
  shape.value.type === 'arrow' && shape.value.arrowBoth
    ? shape.value.strokeWidth * arrowSize * 0.8
    : 0
) // 直线、箭头两端留出箭头长度，箭头尖端不出组件
const lineEnd = computed(
  () =>
    size.value.width -
    (shape.value.type === 'arrow' ? shape.value.strokeWidth * arrowSize * 0.8 : 0)
)
const paint = computed(() => {
  const { fill, stroke, strokeWidth, lineStyle } = shape.value
  const dash = DASH[lineStyle]
  return {
    fill,
    stroke: strokeWidth > 0 ? stroke : 'none',
    'stroke-width': strokeWidth,
    'stroke-dasharray': dash ? dash.map((n) => n * Math.max(strokeWidth, 1)).join(' ') : undefined,
    'stroke-linecap': (lineStyle === 'dotted' ? 'round' : 'butt') as 'round' | 'butt'
  }
})
// 同一大屏可有多个箭头：marker 的 id 按组件区分
const markerId = computed(
  () => 'aj-shape-arrow-' + (props.value!.setup?.widgetId || 'w' + props.widgetIndex)
)

const styleObj = computed(() => {
  const position = props.value!.position
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: size.value.width + 'px',
    height: size.value.height + 'px',
    left: position.left + 'px',
    top: position.top + 'px'
  }
})
</script>

<template>
  <!-- 预览里不拦截鼠标：图形叠在图表上时不挡住下面组件的点击、悬浮提示；设计器里照常选中、拖动 -->
  <div :style="styleObj" :class="ispreview ? 'pointer-events-none' : ''" :data-shape="shape.type">
    <svg
      class="block overflow-visible"
      :width="size.width"
      :height="size.height"
      :viewBox="`0 0 ${size.width} ${size.height}`"
      :style="{ transform: `rotate(${shape.rotate}deg)` }"
    >
      <defs v-if="shape.type === 'arrow'">
        <!-- 箭头大小随线宽；颜色同线条色 -->
        <marker
          :id="markerId"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerUnits="strokeWidth"
          :markerWidth="arrowSize"
          :markerHeight="arrowSize"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" :fill="shape.stroke" />
        </marker>
      </defs>
      <rect
        v-if="shape.type === 'rect'"
        :x="inset"
        :y="inset"
        :width="Math.max(size.width - shape.strokeWidth, 0)"
        :height="Math.max(size.height - shape.strokeWidth, 0)"
        :rx="shape.radius"
        :ry="shape.radius"
        v-bind="paint"
      />
      <ellipse
        v-else-if="shape.type === 'circle'"
        :cx="size.width / 2"
        :cy="size.height / 2"
        :rx="Math.max(size.width / 2 - inset, 0)"
        :ry="Math.max(size.height / 2 - inset, 0)"
        v-bind="paint"
      />
      <line
        v-else
        :x1="lineStart"
        :y1="size.height / 2"
        :x2="lineEnd"
        :y2="size.height / 2"
        v-bind="paint"
        fill="none"
        :marker-end="shape.type === 'arrow' ? `url(#${markerId})` : undefined"
        :marker-start="shape.type === 'arrow' && shape.arrowBoth ? `url(#${markerId})` : undefined"
      />
    </svg>
  </div>
</template>
