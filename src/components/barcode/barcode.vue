<script lang="ts" setup>
import type { QRCodeRenderersOptions } from 'qrcode'
import { computed, nextTick, ref, unref, watch } from 'vue'

import QRCode from 'qrcode'
import JsBarcode from 'jsbarcode'

import { BarcodeFormatEnum, BARCODE_FORMAT_MAP } from './types'

defineOptions({ name: 'Barcode' })

interface BarcodeProps {
  content?: string // 条码内容
  format?: number // DONE @AI：条码格式，对应 BarcodeFormatEnum 枚举
  width?: number // 宽度
  height?: number // 高度（仅一维码使用）
  displayValue?: boolean // 是否显示文本
}

const props = withDefaults(defineProps<BarcodeProps>(), {
  content: '',
  format: BarcodeFormatEnum.QR_CODE,
  width: 200,
  height: 100,
  displayValue: true
})

const emit = defineEmits<{ done: [url: string] }>()

const loading = ref(true)
const canvasRef = ref<Nullable<HTMLCanvasElement>>(null) // 二维码的 Canvas 引用
const imgRef = ref<Nullable<HTMLImageElement>>(null) // 一维码的图片引用
const isQRCode = computed(() => props.format === BarcodeFormatEnum.QR_CODE)
const wrapStyle = computed(() => {
  if (isQRCode.value) {
    return {
      width: props.width + 'px',
      height: props.width + 'px'
    }
  }
  return {
    width: props.width + 'px'
  }
})

/** 生成条码 */
async function generateBarcode() {
  if (!props.content) {
    loading.value = false
    return
  }

  await nextTick()
  loading.value = true
  try {
    if (isQRCode.value) {
      // 生成二维码
      const options: QRCodeRenderersOptions = {
        errorCorrectionLevel: 'M',
        width: props.width
      }
      await QRCode.toCanvas(unref(canvasRef) as HTMLCanvasElement, props.content, options)
      emit('done', (unref(canvasRef) as HTMLCanvasElement).toDataURL())
    } else {
      // 生成一维码
      const format = BARCODE_FORMAT_MAP[props.format] || 'CODE39'
      JsBarcode(unref(imgRef) as HTMLImageElement, props.content, {
        format: format,
        width: 2,
        height: props.height,
        displayValue: props.displayValue,
        margin: 10
      })
      emit('done', (unref(imgRef) as HTMLImageElement).src)
    }
  } catch (error) {
    console.error('生成条码失败:', error)
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.content, props.format],
  () => {
    if (props.content) {
      generateBarcode()
    }
  },
  {
    immediate: true
  }
)

/** 获取条码 Base64 数据 */
function getImageBase64(): string {
  if (isQRCode.value) {
    return (unref(canvasRef) as HTMLCanvasElement)?.toDataURL() || ''
  } else {
    return (unref(imgRef) as HTMLImageElement)?.src || ''
  }
}

defineExpose({
  getImageBase64
})
</script>

<template>
  <div v-loading="loading" class="inline-block" :style="wrapStyle">
    <canvas v-if="isQRCode" ref="canvasRef" class="block max-w-full"></canvas>
    <!--suppress RequiredAttributes：JsBarcode 需要原生图片 -->
    <img v-else ref="imgRef" alt="barcode" class="block max-w-full" />
  </div>
</template>
