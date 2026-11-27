<template>
  <div class="wh-full overflow-hidden" :style="styleColor">
    <!-- 可放大时包一层原生按钮：可 Tab 聚焦，Enter、Space 打开，读屏读出按钮名称；其余情况与原来一样只有图片 -->
    <button
      v-if="zoomable"
      type="button"
      class="block wh-full cursor-zoom-in border-0 bg-transparent p-0"
      :aria-label="zoomLabel"
      :title="zoomLabel"
      @click="handleZoom"
    >
      <img
        class="wh-full"
        :class="transStyle.startRotate ? 'startImg' : ''"
        :style="imgStyle"
        :src="imgStyle.imageAdress"
        alt=""
      />
    </button>
    <img
      v-else
      class="wh-full"
      :class="transStyle.startRotate ? 'startImg' : ''"
      :style="imgStyle"
      :src="imgStyle.imageAdress"
      alt=""
    />
  </div>
</template>
<script lang="ts" setup>
import { createImageViewer } from '@/components/ImageViewer'
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widgetData'

defineOptions({ name: 'WidgetImage' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})

const transStyle = computed(() => objToOne(props.value))

/**
 * 点击放大：配置开启（setup.clickZoom，默认关闭，旧大屏没有该项也按关闭）、有图片地址，且在预览（后台预览、匿名分享）中才生效；
 * 设计器里点击仍用于选中、拖动。放大用宿主的图片预览，点遮罩、关闭按钮或 Esc 关闭
 */
const zoomable = computed(
  () => props.ispreview && !!transStyle.value.clickZoom && !!transStyle.value.imageAdress
)
/** 放大按钮的可访问名称：带上图层名称，同一大屏有多张图片时可区分 */
const zoomLabel = computed(() => '放大查看' + (transStyle.value.layerName || '图片'))
let closeViewer: (() => void) | undefined // 当前打开的放大预览，组件卸载（离开页面、定时刷新重建）时一并关闭
const handleZoom = () => {
  if (!zoomable.value) return
  closeViewer?.()
  closeViewer = createImageViewer({
    urlList: [transStyle.value.imageAdress],
    hideOnClickModal: true,
    zIndex: 9999
  })
}
onBeforeUnmount(() => closeViewer?.())

const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))
const imgStyle = computed(() => ({
  imageAdress: transStyle.value.imageAdress,
  'border-radius': transStyle.value.borderRadius + 'px',
  opacity: transStyle.value.transparency / 100,
  animation: transStyle.value.startRotate
    ? 'ajreport-turn ' + (101 - transStyle.value.rotationSpeed) / 10 + 's linear infinite'
    : 'none'
}))
</script>

<style scoped lang="scss">
.startImg {
  animation: ajreport-turn 1s linear infinite;
}
</style>

<!-- keyframes 不能 scoped（inline style 引用其名称），使用带前缀的唯一名称避免污染宿主 -->
<style lang="scss">
@keyframes ajreport-turn {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
