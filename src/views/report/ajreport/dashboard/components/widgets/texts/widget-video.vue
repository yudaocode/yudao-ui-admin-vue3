<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widget-data'

import { isHlsUrl, mountHlsPlayer } from './hls-player'

defineOptions({ name: 'WidgetVideo' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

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
const boxStyle = computed(() => {
  const { position, width, height, left, top, right } = styleColor.value
  return {
    position,
    width,
    height,
    left,
    top,
    right
  }
}) // HLS 容器的位置、尺寸（同 video 标签）

// ========== HLS 直播流 ==========

const hls = computed(() => isHlsUrl(transStyle.value.videoAdress))
const hlsMode = ref('') // 播放方式：videojs 加载中，mse / native 为 video.js 实际所用（见 hls-player.ts）；便于排查和验收
const hlsHost = ref<HTMLElement>()
let disposeHls: (() => void) | undefined
let mountSeq = 0 // 换地址、卸载后，之前还在加载的播放器创建完立即销毁

/** 销毁 HLS 播放器 */
function unmountHls() {
  mountSeq++
  disposeHls?.()
  disposeHls = undefined
}

/** 创建 HLS 播放器 */
async function mountHls() {
  unmountHls()
  if (!hls.value || !hlsHost.value) {
    return
  }
  const seq = mountSeq
  const host = hlsHost.value
  hlsMode.value = 'videojs'
  try {
    const dispose = await mountHlsPlayer(host, transStyle.value.videoAdress.trim(), {
      loop: !!styleColor.value.loop,
      autoplay: !!styleColor.value.autoplay,
      onMode: (mode) => seq === mountSeq && (hlsMode.value = mode)
    })
    if (seq !== mountSeq) {
      dispose()
      return
    }
    disposeHls = dispose
  } catch (err) {
    console.error('[大屏视频] HLS 播放器加载失败', err)
  }
}

/** 地址、循环、自动播放真的变化时才重建播放器（拖动位置、改尺寸不重建）；v-if 切换后等容器渲染出来 */
watch(
  () =>
    JSON.stringify([
      transStyle.value.videoAdress,
      !!styleColor.value.loop,
      !!styleColor.value.autoplay
    ]),
  () => nextTick(mountHls)
)

/** 初始化 */
onMounted(mountHls)

/** 卸载 */
onBeforeUnmount(unmountHls)
</script>

<template>
  <!-- HLS 直播流（.m3u8）：播放器建在这个空容器里（见 hlsPlayer.ts）；其余地址同原来用 video 标签 -->
  <div
    v-if="hls"
    ref="hlsHost"
    class="block overflow-hidden bg-black wh-full"
    :style="boxStyle"
    :data-hls-mode="hlsMode"
  ></div>
  <video
    v-else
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
