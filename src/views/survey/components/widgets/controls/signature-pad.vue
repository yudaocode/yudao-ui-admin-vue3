<!-- 手写签名板，导出白底 PNG -->
<script lang="ts" setup>
import { useEventListener } from '@vueuse/core'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveySignaturePad' })

defineProps<{
  saving?: boolean // 是否保存中
}>()

const emit = defineEmits<{ cancel: []; confirm: [file: File] }>()

const LINE_WIDTH = 2.5
const PADDING = 12 // 导出图片四周的留白，像素

type Point = { x: number; y: number }

const t = useSurveyText()

const canvasRef = ref<HTMLCanvasElement>()
const strokes = shallowRef<Point[][]>([]) // 笔迹，坐标为画布的 CSS 像素

const isEmpty = computed(() => strokes.value.length === 0)

/** 绘制笔迹 */
function drawStrokes(context: CanvasRenderingContext2D) {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = LINE_WIDTH
  context.strokeStyle = '#111111'
  for (const stroke of strokes.value) {
    context.beginPath()
    context.moveTo(stroke[0].x, stroke[0].y)
    // 只点一下时补一段极短的线，保证圆点可见
    for (const point of stroke.length > 1
      ? stroke.slice(1)
      : [{ ...stroke[0], x: stroke[0].x + 0.1 }]) {
      context.lineTo(point.x, point.y)
    }
    context.stroke()
  }
}

/** 按当前尺寸重绘画布；改变尺寸会清空画布，因此从笔迹恢复 */
function redraw() {
  const canvas = canvasRef.value
  const context = canvas?.getContext('2d')
  if (!canvas || !context) {
    return
  }
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
  context.scale(ratio, ratio)
  drawStrokes(context)
}

/** 获取指针在画布中的位置 */
function getPoint(event: PointerEvent): Point {
  const rect = canvasRef.value!.getBoundingClientRect()
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  }
}

/** 落笔 */
function handleDown(event: PointerEvent) {
  canvasRef.value?.setPointerCapture(event.pointerId)
  strokes.value = [...strokes.value, [getPoint(event)]]
  redraw()
}

/** 移动笔迹 */
function handleMove(event: PointerEvent) {
  if (!canvasRef.value?.hasPointerCapture(event.pointerId)) {
    return
  }
  const current = strokes.value[strokes.value.length - 1]
  strokes.value = [...strokes.value.slice(0, -1), [...current, getPoint(event)]]
  redraw()
}

/** 清空 */
function handleClear() {
  strokes.value = []
  redraw()
}

/** 裁掉空白后导出图片 */
function handleConfirm() {
  const points = strokes.value.flat()
  const left = Math.min(...points.map((point) => point.x)) - PADDING
  const top = Math.min(...points.map((point) => point.y)) - PADDING
  const width = Math.max(...points.map((point) => point.x)) + PADDING - left
  const height = Math.max(...points.map((point) => point.y)) + PADDING - top
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * 2)
  canvas.height = Math.ceil(height * 2)
  const context = canvas.getContext('2d')
  if (!context) {
    return
  }
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.scale(2, 2)
  context.translate(-left, -top)
  drawStrokes(context)
  canvas.toBlob((blob) => {
    if (blob) {
      emit('confirm', new File([blob], 'signature.png', { type: 'image/png' }))
    }
  }, 'image/png')
}

/** 旋转屏幕或窗口变化后重绘 */
useEventListener(window, 'resize', redraw)

/** 弹窗展开后画布才有尺寸 */
onMounted(async () => {
  await nextTick()
  redraw()
})
</script>

<template>
  <div class="signature-pad">
    <canvas
      ref="canvasRef"
      class="signature-pad__canvas"
      role="img"
      :aria-label="t('signaturePad')"
      @pointerdown.prevent="handleDown"
      @pointermove.prevent="handleMove"
    ></canvas>
    <div class="signature-pad__actions">
      <ElButton :disabled="isEmpty || saving" @click="handleClear">{{
        t('signatureClear')
      }}</ElButton>
      <ElButton :disabled="saving" @click="emit('cancel')">{{ t('cancel') }}</ElButton>
      <ElButton type="primary" :disabled="isEmpty" :loading="saving" @click="handleConfirm">
        {{ t('confirm') }}
      </ElButton>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.signature-pad {
  display: flex;
  height: 100%;
  flex-direction: column;
  gap: 12px;

  &__canvas {
    width: 100%;
    height: 240px;
    min-height: 200px;
    touch-action: none;
    cursor: crosshair;
    background: #fff;
    border: 1px dashed var(--survey-border);
    border-radius: 6px;
    box-sizing: border-box;
    flex: 1;
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
  }
}
</style>
