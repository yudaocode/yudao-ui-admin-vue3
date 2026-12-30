<script lang="ts" setup>
import type { QRCodeRenderersOptions } from 'qrcode'
import type { QrcodeLogo } from './types'

import type { PropType } from 'vue'
import { computed, nextTick, onBeforeUnmount, ref, unref, watch } from 'vue'

import QRCode from 'qrcode'

import { cloneDeep, isString } from '@/utils'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'Qrcode' })

const props = defineProps({
  // img 或者 canvas,img不支持logo嵌套
  tag: {
    type: String,
    default: 'canvas',
    validator: (v: string) => ['canvas', 'img'].includes(v)
  },
  // 二维码内容，为空时清空画面
  text: { type: String, default: '' },
  // qrcode.js配置项
  options: {
    type: Object as PropType<QRCodeRenderersOptions>,
    default: () => ({})
  },
  width: { type: Number, default: 200 }, // 宽度
  // logo
  logo: {
    type: [String, Object] as PropType<Partial<QrcodeLogo> | string>,
    default: ''
  },
  // 是否过期
  disabled: { type: Boolean, default: false },
  // 过期提示内容
  disabledText: { type: String, default: '' }
})

const emit = defineEmits<{
  done: [dataUrl: string] // 生成成功，参数为图片 dataURL
  click: [event: MouseEvent] // 点击二维码，点击过期遮罩时不触发
  'disabled-click': [] // 点击过期遮罩
  error: [error: unknown] // 编码失败、logo 加载失败或 canvas 无法导出
}>()

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('qrcode')

const { toCanvas, toDataURL } = QRCode

const loading = ref(true)

const wrapRef = ref<Nullable<HTMLCanvasElement | HTMLImageElement>>(null)

const renderText = computed(() => props.text || '')

const wrapStyle = computed(() => ({ width: props.width + 'px', height: props.width + 'px' }))

// 渲染代次：内容或配置快速变化时，只有最新一次渲染可提交画面、触发 done / error 并结束 loading
let renderId = 0
let isUnmounted = false
let cancelLogo: (() => void) | undefined // 取消加载中的 logo（解绑图片回调）

/** 将离屏 canvas 的画面与尺寸提交到页面 canvas */
function commitCanvas(source: HTMLCanvasElement, target: HTMLCanvasElement) {
  target.width = source.width
  target.height = source.height
  target.style.width = source.style.width
  target.style.height = source.style.height
  target.getContext('2d')?.drawImage(source, 0, 0)
}

/** 清空已显示的二维码（canvas 画面、img 地址） */
function clearQrcode() {
  const target = unref(wrapRef)
  if (!target) {
    return
  }
  if (target instanceof HTMLCanvasElement) {
    target.getContext('2d')?.clearRect(0, 0, target.width, target.height)
  } else {
    target.removeAttribute('src')
  }
}

/** 生成二维码（含 Logo） */
async function initQrcode() {
  const id = ++renderId
  cancelLogo?.()
  const isStale = () => isUnmounted || id !== renderId
  // 空文本：同样作废之前的渲染与加载中的 logo，结束 loading 并清空旧画面，不触发 done
  if (!renderText.value) {
    loading.value = false
    await nextTick()
    if (!isStale()) {
      clearQrcode()
    }
    return
  }
  loading.value = true
  try {
    await nextTick()
    if (isStale()) {
      return
    }
    const options = cloneDeep(props.options || {})
    // 容错率：img、canvas 一致，默认对内容少的二维码采用高容错率，内容多的二维码采用低容错率
    options.errorCorrectionLevel =
      options.errorCorrectionLevel || getErrorCorrectionLevel(unref(renderText))
    if (props.tag === 'canvas') {
      const _width: number = await getOriginWidth(unref(renderText), options)
      if (isStale()) {
        return
      }
      options.scale = props.width === 0 ? undefined : (props.width / _width) * 4
      // 先绘制到离屏 canvas，确认仍是最新一次渲染后再提交到页面，避免旧渲染覆盖新画面
      let canvasRef = document.createElement('canvas')
      await toCanvas(canvasRef, unref(renderText), options)
      if (isStale()) {
        return
      }
      if (props.logo) {
        try {
          canvasRef = await createLogoCode(canvasRef, isStale)
        } catch (error) {
          // logo 加载失败：提示错误，仍展示不带 logo 的二维码
          if (isStale()) {
            return
          }
          emit('error', error)
        }
        if (isStale()) {
          return
        }
      }
      const target = unref(wrapRef) as HTMLCanvasElement | null
      if (!target) {
        return
      }
      commitCanvas(canvasRef, target)
      // 跨域 logo 污染 canvas 时 toDataURL 会抛出异常，由下方 catch 触发 error
      emit('done', canvasRef.toDataURL())
    } else {
      const url = await toDataURL(renderText.value, {
        width: props.width,
        ...options
      })
      if (isStale()) {
        return
      }
      const target = unref(wrapRef) as HTMLImageElement | null
      if (!target) {
        return
      }
      target.src = url
      emit('done', url)
    }
  } catch (error) {
    // 编码失败等：不触发 done
    if (!isStale()) {
      emit('error', error)
    }
  } finally {
    if (!isStale()) {
      loading.value = false
    }
  }
}

watch(
  () => [renderText.value, props.width, props.options, props.logo, props.tag],
  () => {
    initQrcode()
  },
  {
    deep: true,
    immediate: true
  }
)

/** 在二维码副本上绘制 logo：logo 加载失败时，调用方仍可使用不带 logo 的二维码 */
function createLogoCode(
  qrCanvas: HTMLCanvasElement,
  isStale: () => boolean
): Promise<HTMLCanvasElement> {
  const canvasRef = document.createElement('canvas')
  canvasRef.width = qrCanvas.width
  canvasRef.height = qrCanvas.height
  canvasRef.style.width = qrCanvas.style.width
  canvasRef.style.height = qrCanvas.style.height
  const canvasWidth = canvasRef.width
  const logoOptions: QrcodeLogo = Object.assign(
    {
      logoSize: 0.15,
      bgColor: '#ffffff',
      borderSize: 0.05,
      crossOrigin: 'anonymous',
      borderRadius: 8,
      logoRadius: 0
    },
    isString(props.logo) ? {} : props.logo
  )
  const {
    logoSize = 0.15,
    bgColor = '#ffffff',
    borderSize = 0.05,
    crossOrigin = 'anonymous',
    borderRadius = 8,
    logoRadius = 0
  } = logoOptions
  const logoSrc = isString(props.logo) ? props.logo : props.logo.src
  const logoWidth = canvasWidth * logoSize
  const logoXY = (canvasWidth * (1 - logoSize)) / 2
  const logoBgWidth = canvasWidth * (logoSize + borderSize)
  const logoBgXY = (canvasWidth * (1 - logoSize - borderSize)) / 2

  const ctx = canvasRef.getContext('2d')
  if (!ctx) {
    return Promise.resolve(qrCanvas)
  }
  ctx.drawImage(qrCanvas, 0, 0)

  // logo 底色
  canvasRoundRect(ctx)(logoBgXY, logoBgXY, logoBgWidth, logoBgWidth, borderRadius)
  ctx.fillStyle = bgColor
  ctx.fill()

  // logo
  const image = new Image()

  // 使用image绘制可以避免某些跨域情况
  const drawLogoWithImage = (image: HTMLImageElement) => {
    ctx.drawImage(image, logoXY, logoXY, logoWidth, logoWidth)
  }

  // 使用canvas绘制以获得更多的功能
  const drawLogoWithCanvas = (image: HTMLImageElement) => {
    const canvasImage = document.createElement('canvas')
    canvasImage.width = logoXY + logoWidth
    canvasImage.height = logoXY + logoWidth
    const imageCanvas = canvasImage.getContext('2d')
    if (!imageCanvas || !ctx) {
      return
    }
    imageCanvas.drawImage(image, logoXY, logoXY, logoWidth, logoWidth)

    canvasRoundRect(ctx)(logoXY, logoXY, logoWidth, logoWidth, logoRadius)
    if (!ctx) {
      return
    }
    const fillStyle = ctx.createPattern(canvasImage, 'no-repeat')
    if (fillStyle) {
      ctx.fillStyle = fillStyle
      ctx.fill()
    }
  }

  // 将 logo 绘制到 canvas 上：先绑定回调再设置 src；被新的渲染取消或卸载时解绑回调
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const detach = () => {
      image.onload = null
      image.onerror = null
      if (cancelLogo === cancel) {
        cancelLogo = undefined
      }
    }
    const cancel = () => {
      detach()
      resolve(qrCanvas)
    }
    cancelLogo = cancel
    image.onload = () => {
      detach()
      if (isStale()) {
        return resolve(qrCanvas)
      }
      try {
        logoRadius ? drawLogoWithCanvas(image) : drawLogoWithImage(image)
        resolve(canvasRef)
      } catch (error) {
        reject(error)
      }
    }
    image.onerror = () => {
      detach()
      reject(new Error(`Qrcode logo load failed: ${logoSrc}`))
    }
    if (crossOrigin || logoRadius) {
      image.setAttribute('crossOrigin', crossOrigin)
    }
    ;(image as any).src = logoSrc
  })
}

/** 得到原QrCode的大小，以便缩放得到正确的QrCode大小 */
async function getOriginWidth(content: string, options: QRCodeRenderersOptions) {
  const _canvas = document.createElement('canvas')
  await toCanvas(_canvas, content, options)
  return _canvas.width
}

/** 对于内容少的QrCode，增大容错率 */
function getErrorCorrectionLevel(content: string) {
  if (content.length > 36) {
    return 'M'
  } else if (content.length > 16) {
    return 'Q'
  } else {
    return 'H'
  }
}

/** copy来的方法，用于绘制圆角 */
function canvasRoundRect(ctx: CanvasRenderingContext2D) {
  return (x: number, y: number, w: number, h: number, r: number) => {
    const minSize = Math.min(w, h)
    if (r > minSize / 2) {
      r = minSize / 2
    }
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
    return ctx
  }
}

/** 触发二维码点击事件 */
function clickCode(event: MouseEvent) {
  emit('click', event)
}

/** 触发失效二维码的点击事件 */
function disabledClick() {
  emit('disabled-click')
}

/** 卸载 */
onBeforeUnmount(() => {
  isUnmounted = true
  renderId++
  cancelLogo?.()
})
</script>

<template>
  <div v-loading="loading" :class="[prefixCls, 'relative inline-block']" :style="wrapStyle">
    <component :is="tag" ref="wrapRef" @click="clickCode" />
    <!-- 过期遮罩：二维码固定白底，遮罩与文字颜色不随主题变化 -->
    <div
      v-if="disabled"
      class="absolute left-0 top-0 h-full w-full flex items-center justify-center bg-[rgb(255_255_255/95%)] text-gray-800"
      @click="disabledClick"
    >
      <div class="absolute left-[50%] top-[50%] font-bold -translate-x-1/2 -translate-y-1/2">
        <Icon :size="30" color="var(--el-color-primary)" icon="ep:refresh-right" />
        <div>{{ disabledText }}</div>
      </div>
    </div>
  </div>
</template>
