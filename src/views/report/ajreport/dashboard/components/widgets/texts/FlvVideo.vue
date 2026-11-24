<!-- 移植自 AJ-Report components/FlvVideo.vue：flv.js 换成 mpegts.js（动态导入），sortedPlayers 的副作用挪到 watcher -->
<template>
  <div class="video-container" :class="`layout-${currentLayout}`" :style="styleObj">
    <div
      v-for="(player, index) in sortedPlayers"
      :key="player.videoId"
      class="video-item"
      :style="getItemStyle(index)"
    >
      <video
        :ref="(el) => setVideoElement(player.videoId, el)"
        class="video-element"
        :class="`video-${player.videoId}`"
        controls
        autoplay
        muted
      ></video>
      <!-- <span class="video-title">通道_{{ (player.videoId + 1) }}</span> -->
      <div v-if="player.src === ''" class="video-placeholder">
        <svg
          t="1745889737159"
          class="icon"
          viewBox="0 0 1024 1024"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          p-id="4930"
          width="48"
          height="48"
        >
          <path
            d="M504.832 644.608c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016-38.4-86.016-86.016-86.016z m422.4 250.88h-153.088c118.784-84.48 196.096-222.72 196.096-379.392 0-257.024-208.384-465.408-465.408-465.408S39.424 258.56 39.424 515.584s208.384 465.408 465.408 465.408h422.4c23.552 0 43.008-19.456 43.008-43.008s-19.456-42.496-43.008-42.496z m-422.4 0c-209.408 0-379.392-169.984-379.392-379.392s169.984-379.392 379.392-379.392 379.392 169.984 379.392 379.392c0 209.408-169.984 379.392-379.392 379.392zM289.792 430.08c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016S337.408 430.08 289.792 430.08z m250.88 92.672c0-19.968-15.872-35.84-35.84-35.84s-35.84 15.872-35.84 35.84 15.872 35.84 35.84 35.84 35.84-15.872 35.84-35.84zM712.704 430.08c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016S759.808 430.08 712.704 430.08zM504.832 215.04c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016S552.448 215.04 504.832 215.04z"
            fill="#ffffff"
            p-id="4931"
          />
        </svg>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>；按需加载 mpegts.js、分屏布局、播放器的创建/停止/销毁和卸载清理不变；父组件调用的 setLayout、startPreview、stop 经 defineExpose 暴露；ElMessage 改用宿主 useMessage
// TODO @AI：uncoss
defineOptions({ name: 'FlvVideo' })

const props = defineProps({
  maxPlayers: {
    type: Number,
    default: 9 // 3x3最大数量
  },
  indexs: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  styleObj: {
    type: Object,
    default: () => ({})
  }
})
const message = useMessage()

let timer: ReturnType<typeof setTimeout> | null = null
let isUnmounted = false
let mpegts: any = null // mpegts.js 模块，动态导入后赋值
const currentLayout = ref('1x1')
const players = reactive<Record<string, any>>({}) // 对象存储，key为videoId
// 每个播放位的 <video> 元素，key为videoId
const videoElements = new Map<string, HTMLVideoElement>()
const setVideoElement = (videoId, el) => {
  if (el) {
    videoElements.set(String(videoId), el)
  } else {
    videoElements.delete(String(videoId))
  }
}

// 获取当前布局下的最大播放器数量
const getMaxPlayerCount = () => {
  const [rows, cols] = currentLayout.value.split('x').map(Number)
  return rows * cols
}

// 根据indexs排序后的播放器数组（纯计算，不含副作用）
const sortedPlayers = computed(() => {
  const maxCount = getMaxPlayerCount()
  const result: any[] = []

  // 1. 先添加indexs中存在的播放器
  props.indexs.slice(0, maxCount).forEach((videoId) => {
    if (players[videoId]) {
      result.push(players[videoId])
    } else {
      // 如果不存在则创建新播放器占位
      result.push({
        videoId,
        active: false,
        flvPlayer: null,
        src: ''
      })
    }
  })

  // 2. 如果还有空位，添加空白占位
  while (result.length < maxCount) {
    result.push({
      videoId: `placeholder-${result.length}`,
      active: false,
      flvPlayer: null,
      src: ''
    })
  }

  return result
})

// 停止指定播放器
const stopPlayer = (videoId) => {
  const player = players[videoId]
  if (player && player.flvPlayer) {
    const flvPlayer = player.flvPlayer
    // 先清空引用，避免销毁过程中事件回调再次进入
    player.active = false
    player.flvPlayer = null
    player.src = ''
    try {
      flvPlayer.pause()
      flvPlayer.unload()
      flvPlayer.detachMediaElement()
      flvPlayer.destroy()
    } catch (err) {
      console.error('Stop player error:', err)
    }
  }
}

// 停止所有播放器
const stopAll = () => {
  Object.keys(players).forEach((videoId) => {
    stopPlayer(videoId)
  })
}

// 停止不在 ids 中的播放器
const stopPlayersNotIn = (ids) => {
  Object.keys(players).forEach((videoId) => {
    if (!(ids || []).includes(Number(videoId))) {
      stopPlayer(videoId)
    }
  })
}

// 更新布局
const updateLayout = () => {
  const count = Math.min(props.indexs.length, getMaxPlayerCount())
  let layout = '1x1'
  if (count > 4) {
    layout = '3x3'
  } else if (count > 1) {
    layout = '2x2'
  }
  currentLayout.value = layout
}

// 同步播放器状态
const syncPlayers = (newIds, oldIds) => {
  if (timer) {
    clearTimeout(timer)
  }
  timer = setTimeout(() => {
    const maxCount = getMaxPlayerCount()
    const idsToKeep = newIds.slice(0, maxCount)

    // 停止不再需要的播放器
    oldIds.forEach((videoId) => {
      if (!idsToKeep.includes(videoId)) {
        stopPlayer(videoId)
      }
    })

    // 更新布局
    updateLayout()

    if (timer) clearTimeout(timer)
  }, 0)
}

// 设置分屏布局
const setLayout = (layout) => {
  return new Promise<void>((resolve) => {
    const validLayouts = ['1x1', '2x2', '3x3']
    if (!validLayouts.includes(layout)) {
      console.error(`Invalid layout: ${layout}. Supported layouts are ${validLayouts.join(', ')}`)
      return
    }
    currentLayout.value = layout
    nextTick(resolve)
  })
}

const getFileExtension = (url) => {
  // 匹配最后一个点后的字母数字组合（忽略查询参数和哈希）
  const match = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(url.split('/').pop())
  return match ? match[1].toLowerCase() : ''
}

// 确保 mpegts.js 已加载
const ensureMpegts = async () => {
  if (!mpegts) {
    const mod: any = await import('mpegts.js')
    mpegts = markRaw(mod.default || mod)
  }
  return mpegts
}

// 创建FLV播放器
const createPlayer = async (src, videoId) => {
  let lib
  try {
    lib = await ensureMpegts()
  } catch (err) {
    console.error('mpegts.js load failed:', err)
    message.error('Playback error:' + err)
    return
  }
  await nextTick()
  if (isUnmounted) return

  const videoElement = videoElements.get(String(videoId)) || null
  if (!videoElement) {
    // console.error(`Video element not found for videoId: ${videoId}`)
    return
  }

  if (lib.isSupported()) {
    const flvPlayer = markRaw(
      lib.createPlayer({
        type: getFileExtension(src),
        url: src,
        isLive: true
      })
    )

    flvPlayer.attachMediaElement(videoElement)
    flvPlayer.load()

    // 初始化播放器状态
    players[videoId] = {
      active: false,
      flvPlayer,
      src,
      videoId
    }

    // 添加事件监听
    flvPlayer.on(lib.Events.METADATA_ARRIVED, () => {
      if (players[videoId]) {
        players[videoId].active = true
      }
    })

    flvPlayer.on(lib.Events.ERROR, (err) => {
      console.error('FLV player error:', err)
      stopPlayer(videoId)
      message.error('Playback error:' + err)
    })

    try {
      const playResult = flvPlayer.play()
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch((err) => {
          console.error('Playback error:', err)
          stopPlayer(videoId)
          message.error('Playback error:' + err)
        })
      }
    } catch (err) {
      console.error('Playback error:', err)
      stopPlayer(videoId)
      message.error('Playback error:' + err)
    }
  }
}

// 开始预览指定视频
const startPreview = (src, videoId) => {
  if (!src) {
    console.error('No video source provided')
    return
  }

  // 如果已经存在相同的播放器且src相同，则不处理
  if (players[videoId] && players[videoId].src === src && players[videoId].active) {
    return
  }

  // 停止当前播放器（如果存在）
  if (players[videoId]) {
    stopPlayer(videoId)
  }

  createPlayer(src, videoId)
}

// 停止所有视频播放
const stop = () => {
  stopAll()
}

// 获取视频项的样式
const getItemStyle = (index) => {
  const [rows, cols] = currentLayout.value.split('x').map(Number)
  const maxIndex = rows * cols - 1

  if (index > maxIndex) {
    return { display: 'none' }
  }

  return {
    width: `${100 / cols}%`,
    height: `${100 / rows}%`
  }
}

watch(
  () => props.indexs,
  (newIds, oldIds = []) => {
    // 源 sortedPlayers 里的副作用：清理不在 indexs 中的播放器
    stopPlayersNotIn(newIds)
    syncPlayers(newIds, oldIds)
  },
  { immediate: true, deep: true }
)

onMounted(async () => {
  try {
    // 动态导入 mpegts.js（flv.js 的维护版，接口兼容）
    const mod: any = await import('mpegts.js')
    if (isUnmounted) return
    mpegts = markRaw(mod.default || mod)
    if (!mpegts.isSupported()) {
      console.error('FLV is not supported in this browser')
    }
  } catch (err) {
    console.error('mpegts.js load failed:', err)
  }
})

onBeforeUnmount(() => {
  isUnmounted = true
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  stopAll()
})

// 给 widgetVideoMonitor 调用
defineExpose({ setLayout, startPreview, stop })
</script>

<style scoped>
.video-container {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  background-color: #000;
  flex-wrap: wrap;
}

.video-item {
  position: relative;
  border: 1px solid #333;
  box-sizing: border-box;
}

.video-element {
  width: 100%;
  height: 100%;
  object-fit: cover;

  /* background-color: #000; */
}

.video-title {
  position: absolute;
  top: 10px;
  right: 10px;
  font-size: 14px;
  font-weight: bold;
  color: red;
}

.video-placeholder {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  width: 100%;
  height: 100%;
  font-size: 14px;
  color: #fff;
  background-color: #222;
  align-items: center;
  justify-content: center;
}

/* 不同布局下的样式 */
.layout-1x1 .video-item {
  width: 100% !important;
  height: 100% !important;
}

.layout-2x2 .video-item {
  width: 50% !important;
  height: 50% !important;
}

.layout-3x3 .video-item {
  width: 33.33% !important;
  height: 33.33% !important;
}
</style>
