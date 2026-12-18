<script lang="ts" setup>
defineOptions({ name: 'IFrame' })

const props = withDefaults(defineProps<{ src?: string }>(), { src: '' })
const loading = ref(true)
const frameRef = ref<HTMLIFrameElement | null>(null)
/** 加载完成：通过模板的 @load 绑定，在 iframe 创建时就注册，不会错过加载事件 */
const handleLoad = () => {
  loading.value = false
}

watch(
  () => props.src,
  () => {
    loading.value = true
  }
)

/** 卸载 */
onBeforeUnmount(() => {
  if (!frameRef.value) {
    return
  }
  frameRef.value.src = 'about:blank'
})
</script>
<template>
  <div
    v-loading="loading"
    class="w-full h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding)-2px)]"
  >
    <iframe
      ref="frameRef"
      :src="props.src"
      @load="handleLoad"
      frameborder="0"
      scrolling="auto"
      height="100%"
      width="100%"
      allowfullscreen="true"
      webkitallowfullscreen="true"
      mozallowfullscreen="true"
    ></iframe>
  </div>
</template>
