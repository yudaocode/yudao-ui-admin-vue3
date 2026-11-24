<template>
  <div :style="styleObj">
    <div :style="containerStyle" class="flex items-center justify-center">
      <div :style="progressBarStyle">
        <div :style="flowingLightStyle"></div>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，流光的底色、方向、角度、颜色、速度、旋转中心直接由配置计算（原来在挂载和配置变化时逐项拷贝），样式和动画不变
// TODO @AI：uncoss DONE：.container 的居中布局改成 UnoCSS 类；.progress-bar 的宽高被内联样式覆盖、.flowling-light 拼错从未生效（流光样式全在内联里），一并删除；keyframes 要被内联 animation 按名称引用，保留为全局样式
defineOptions({ name: 'widgetFlowLine' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})

const optionsStyle = computed(() => props.value!.position) // 样式
const optionsSetup = computed(() => props.value!.setup)

const styleObj = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px'
}))
const containerStyle = computed(() => ({
  width: optionsStyle.value.width + 'px'
}))
const progressBarStyle = computed(() => ({
  background: optionsSetup.value.background, // 底色
  width: '100%',
  height: optionsStyle.value.height + 'px',
  position: 'relative' as const,
  overflow: 'hidden' as const,
  flexDirection: (optionsSetup.value.flowDirection === 'left' ? 'row-reverse' : 'row') as
    'row-reverse' | 'row', // 根据流光方向设置进度条的方向
  transform: `rotate(${optionsSetup.value.rotationAngle}deg)`, // 添加旋转角度
  transformOrigin: optionsSetup.value.flowingLightRotationCenter // 设置旋转中心
}))
const flowingLightStyle = computed(() => {
  const speed = optionsSetup.value.flowingLightSpeed
  let duration = 0 // 初始化动画持续时间
  if (speed === 'low') {
    duration = 8 // 低速持续时间
  } else if (speed === 'medium') {
    duration = 4 // 中速持续时间
  } else if (speed === 'high') {
    duration = 2 // 高速持续时间
  }
  return {
    height: '4px',
    width: '80px',
    background: 'linear-gradient(to right, transparent,' + optionsSetup.value.lightColor + ')',
    position: 'absolute' as const,
    animation:
      optionsSetup.value.flowDirection === 'right'
        ? `ajreport_right_to_left ${duration}s 0s infinite`
        : `ajreport_left_to_right ${duration}s 0s infinite` // 根据流光方向设置动画
  }
})
</script>
<style>
/* 非 scoped：keyframes 要被内联 animation 按名称引用，加 ajreport_ 前缀避免影响宿主 */
@keyframes ajreport_left_to_right {
  0% {
    left: -80px;
  }

  100% {
    left: calc(100% + 80px);
  }
}

@keyframes ajreport_right_to_left {
  0% {
    right: -80px;
  }

  100% {
    right: calc(100% + 80px);
  }
}
</style>
