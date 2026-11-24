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
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widgetData'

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
