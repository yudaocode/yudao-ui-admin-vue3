<script lang="ts" setup>
import type { CSSProperties } from 'vue'
import type { CropendResult, CropperImageProps } from './types'
import Cropper from 'cropperjs'
import { useDebounceFn } from '@vueuse/core'

import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'CropperImage' })

const props = withDefaults(defineProps<CropperImageProps>(), {
  src: '',
  alt: '',
  circled: false,
  realTimePreview: true,
  coordinatesOnly: false,
  aspectRatio: 1,
  transformable: true,
  height: '360px',
  crossorigin: undefined,
  options: () => ({})
})

const emit = defineEmits<{
  cropend: [result: CropendResult]
  ready: [cropper: Cropper]
  cropendError: []
}>()
const attrs = useAttrs()
const imgElRef = ref<HTMLImageElement>()
const containerRef = ref<HTMLElement>()
const cropper = shallowRef<Cropper>() // 不做深层代理，保持实例原样以便比较和调用 DOM 方法

const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('cropper-image')
const debounceRealTimeCropped = useDebounceFn(realTimeCropped, 80)

const getClass = computed(() => [prefixCls, attrs.class])
const getWrapperStyle = computed((): CSSProperties => ({
  height: `${`${props.height}`.replace(/px/, '')}px`
}))

/** 初始化裁剪器，图片加载完成后发出 ready */
async function init() {
  const imgEl = unref(imgElRef)
  const containerEl = unref(containerRef)
  if (!imgEl || !containerEl) {
    return
  }

  const instance = new Cropper(imgEl, { container: containerEl, ...props.options })
  cropper.value = instance
  const cropperSelection = instance.getCropperSelection()
  const cropperImage = instance.getCropperImage()
  if (!cropperSelection || !cropperImage) {
    return
  }

  cropperSelection.initialCoverage = 0.5
  cropperSelection.aspectRatio = props.aspectRatio
  cropperSelection.movable = true
  cropperSelection.resizable = true
  cropperSelection.addEventListener('change', debounceRealTimeCropped)

  cropperImage.rotatable = props.transformable
  cropperImage.scalable = props.transformable
  cropperImage.skewable = props.transformable
  cropperImage.translatable = props.transformable
  cropperImage.addEventListener('transform', debounceRealTimeCropped)

  // load 事件只发生在 Shadow DOM 内部的 img 上，不会冒泡到宿主元素，用 $ready 等待加载结果
  try {
    await cropperImage.$ready()
  } catch {
    emit('cropendError')
    return
  }
  // 等待期间组件已卸载或重新初始化时，不再发出旧实例的事件
  if (cropper.value !== instance) {
    return
  }
  emit('ready', instance)
  realTimeCropped()
}

/** 实时预览 */
function realTimeCropped() {
  if (props.realTimePreview) {
    cropped()
  }
}

/** 导出裁剪结果：PNG dataURL 和原图坐标 */
async function cropped() {
  const selection = cropper.value?.getCropperSelection()
  if (!selection) {
    return
  }

  const imgInfo = getSourceImageCoordinates(selection)
  if (props.coordinatesOnly) {
    emit('cropend', { imgBase64: '', imgInfo })
    return
  }

  let canvas: HTMLCanvasElement
  try {
    canvas = await selection.$toCanvas()
  } catch {
    // 跨域图片污染画布等导出失败时，保持上一次的预览
    return
  }
  // 弹窗关闭等导致选区为 0 尺寸时，没有可导出的内容
  if (!canvas.width || !canvas.height) {
    return
  }
  if (props.circled) {
    canvas = getRoundedCanvas(canvas)
  }
  canvas.toBlob((blob) => {
    if (!blob) {
      return
    }
    const fileReader = new FileReader()
    fileReader.onloadend = (e) => {
      emit('cropend', { imgBase64: (e.target?.result as string) ?? '', imgInfo })
    }
    fileReader.onerror = () => emit('cropendError')
    fileReader.readAsDataURL(blob)
  }, 'image/png')
}

/**
 * 将选区坐标转换为原图坐标：取选区与图片的交集，无交集时返回空区域
 *
 * 按图片显示区域等比换算，适用于未旋转、未斜切的图片（缩放、平移不影响）
 */
function getSourceImageCoordinates(selection: HTMLElement) {
  const cropperImage = cropper.value?.getCropperImage()
  if (!cropperImage) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    }
  }
  const selectionRect = selection.getBoundingClientRect()
  const imageRect = cropperImage.getBoundingClientRect()
  const naturalWidth = cropperImage.$image.naturalWidth
  const naturalHeight = cropperImage.$image.naturalHeight
  if (!imageRect.width || !imageRect.height || !naturalWidth || !naturalHeight) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    }
  }
  const scaleX = naturalWidth / imageRect.width
  const scaleY = naturalHeight / imageRect.height
  // 选区与图片显示区域的交集，四个方向都裁剪
  const left = Math.max(selectionRect.left, imageRect.left)
  const top = Math.max(selectionRect.top, imageRect.top)
  const right = Math.min(selectionRect.left + selectionRect.width, imageRect.left + imageRect.width)
  const bottom = Math.min(
    selectionRect.top + selectionRect.height,
    imageRect.top + imageRect.height
  )
  if (right <= left || bottom <= top) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    }
  }
  const x = Math.min(naturalWidth - 1, Math.round((left - imageRect.left) * scaleX))
  const y = Math.min(naturalHeight - 1, Math.round((top - imageRect.top) * scaleY))
  return {
    x,
    y,
    width: Math.min(naturalWidth - x, Math.max(1, Math.round((right - left) * scaleX))),
    height: Math.min(naturalHeight - y, Math.max(1, Math.round((bottom - top) * scaleY)))
  }
}

/** 生成圆形图片画布 */
function getRoundedCanvas(sourceCanvas: HTMLCanvasElement) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  const width = sourceCanvas.width
  const height = sourceCanvas.height
  canvas.width = width
  canvas.height = height
  context.imageSmoothingEnabled = true
  context.drawImage(sourceCanvas, 0, 0, width, height)
  context.globalCompositeOperation = 'destination-in'
  context.beginPath()
  context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, 2 * Math.PI, true)
  context.fill()
  return canvas
}

/** 初始化 */
onMounted(init)

/** 卸载 */
onUnmounted(() => {
  cropper.value?.destroy()
  cropper.value = undefined
})
</script>

<template>
  <div ref="containerRef" :class="getClass" :style="getWrapperStyle">
    <img v-show="false" ref="imgElRef" :alt="alt" :crossorigin="crossorigin" :src="src" />
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-cropper-image;

.#{$prefix-cls} {
  // cropperjs 动态插入的自定义元素不受 scoped 样式约束，需要穿透设置高度
  > :deep(cropper-canvas) {
    height: 100%;
  }
}
</style>
