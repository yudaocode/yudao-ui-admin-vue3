<template>
  <div class="iframe-container" :style="containerStyle">
    <transition :name="transitionName">
      <iframe
        v-if="hasIframes"
        :ref="`iframe-${currentIframeIndex}`"
        :key="`iframe-${currentIframeIndex}`"
        :style="iframeStyle"
        :src="processedUrl"
        width="100%"
        height="100%"
        class="iframe"
      ></iframe>
    </transition>

    <!-- 切换按钮，只在有多个iframe时显示 -->
    <div v-if="hasMultipleUrls" class="iframe-switcher">
      <div
        v-for="(iframe, index) in iframeUrls"
        :key="index"
        :class="['switcher-dot', currentIframeIndex === index ? 'active' : '']"
        @click="switchToIframe(index)"
        :title="iframe.name || `地址${index + 1}`"
      >
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，objToOne 直接用 support/widgetMixin.js 导出的纯函数；地址列表、URL 参数替换、切换动画、自动切换和卸载清理不变
// TODO @AI：uncoss
import { objToOne } from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

defineOptions({ name: 'WidgetIframe' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const route = useRoute()

const currentIframeIndex = ref(0)
const processedUrl = ref('')
let switchTimer: ReturnType<typeof setInterval> | null = null

const transStyle = computed(() => objToOne(props.value))
// 容器样式 - 分离样式属性
const containerStyle = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))
// iframe样式
const iframeStyle = {
  width: '100%',
  height: '100%',
  border: 'none'
}
// 获取iframe地址数组
const iframeUrls = computed<any[]>(() => transStyle.value.iframeUrls || [])
// 判断是否有iframe地址配置
const hasIframes = computed(() => iframeUrls.value.length > 0)
// 判断是否有多个iframe地址
const hasMultipleUrls = computed(() => iframeUrls.value.length > 1)
// 当前显示的iframe地址
const currentIframeUrl = computed(() => {
  if (!hasIframes.value || currentIframeIndex.value >= iframeUrls.value.length) {
    return ''
  }
  return iframeUrls.value[currentIframeIndex.value].url
})
// 根据选择的动画效果返回transition名称
const transitionName = computed(() => {
  const effect = transStyle.value.transitionEffect
  if (!effect || effect === 'none') return ''
  return effect
})

/** 地址里的 {key} 换成当前页面 URL 上的同名参数 */
const toGetUrl = (url) => {
  if (!url || (url.indexOf('{') < 0 && url.indexOf('}') < 0)) {
    return url
  }
  const reg = /{[a-zA-Z0-9]*\}/g
  const list = url.match(reg)
  if (!list) return url
  let result = url
  const query = route.query
  for (let i = 0; i < list.length; i++) {
    const sub = list[i]
    const key = sub.replace('{', '').replace('}', '')
    result = result.replace(sub, query[key] || '')
  }
  return result
}

// 更新处理后的URL
const updateUrl = () => {
  processedUrl.value = currentIframeUrl.value ? toGetUrl(currentIframeUrl.value) : ''
}

// 切换到指定的iframe
const switchToIframe = (index) => {
  if (index === currentIframeIndex.value || index >= iframeUrls.value.length) return
  currentIframeIndex.value = index
}

// 清除自动切换定时器
const clearSwitchTimer = () => {
  if (switchTimer) {
    clearInterval(switchTimer)
    switchTimer = null
  }
}

// 设置自动切换
const setupAutoSwitch = () => {
  clearSwitchTimer()
  const interval = transStyle.value.autoSwitchInterval
  if (interval && interval > 0 && iframeUrls.value.length > 1) {
    switchTimer = setInterval(() => {
      currentIframeIndex.value = (currentIframeIndex.value + 1) % iframeUrls.value.length
    }, interval * 1000)
  }
}

watch(
  () => props.value,
  () => {
    // 如果配置变化，重新设置自动切换
    setupAutoSwitch()
    // 更新处理后的URL
    updateUrl()
    // 当iframe列表变更时，确保当前索引在有效范围内
    if (hasIframes.value && currentIframeIndex.value >= iframeUrls.value.length) {
      currentIframeIndex.value = 0
    }
  },
  { deep: true }
)
watch(currentIframeUrl, () => updateUrl())

onMounted(() => {
  setupAutoSwitch()
  updateUrl()
})

onBeforeUnmount(() => {
  // 组件销毁前清除定时器
  clearSwitchTimer()
})
</script>

<style scoped lang="scss">
.iframe-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: none;
}

/* 切换指示器样式 */
.iframe-switcher {
  position: absolute;
  bottom: 10px;
  left: 50%;
  z-index: 10;
  display: flex;
  transform: translateX(-50%);
  gap: 8px;
}

.switcher-dot {
  width: 10px;
  height: 10px;
  cursor: pointer;
  background-color: rgb(255 255 255 / 50%);
  border-radius: 50%;
  transition: all 0.3s;
}

.switcher-dot.active {
  background-color: #fff;
  box-shadow: 0 0 5px rgb(255 255 255 / 80%);
}

/* 淡入淡出动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 滑动动画 */
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.5s;
}

.slide-enter-from {
  transform: translateX(100%);
}

.slide-leave-to {
  transform: translateX(-100%);
}

/* 缩放动画 */
.zoom-enter-active,
.zoom-leave-active {
  transition:
    transform 0.5s,
    opacity 0.5s;
}

.zoom-enter-from {
  opacity: 0;
  transform: scale(0.8);
}

.zoom-leave-to {
  opacity: 0;
  transform: scale(1.2);
}
</style>
