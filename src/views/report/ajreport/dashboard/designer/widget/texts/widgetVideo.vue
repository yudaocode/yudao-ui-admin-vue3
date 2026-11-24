<template>
  <video
    class="block wh-full"
    :style="styleColor"
    :src="styleColor.videoAdress"
    controls
    :loop="styleColor.loop"
    :autoplay="styleColor.autoplay"
    :muted="styleColor.autoplay"
  >
    您的浏览器不支持 video 标签。
  </video>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，objToOne 直接用 support/widgetMixin.js 导出的纯函数；视频地址、循环、自动播放（自动播放时静音）不变
// TODO @AI：uncoss；DONE：U1 video 的块级显示和宽高改成 block wh-full 类，没有元素使用的 .container 删除，删除样式块
import { objToOne } from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

defineOptions({ name: 'WidgetVideo' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  videoAdress: transStyle.value.videoAdress,
  loop: transStyle.value.isLoop,
  autoplay: transStyle.value.autoplay
}))
</script>
