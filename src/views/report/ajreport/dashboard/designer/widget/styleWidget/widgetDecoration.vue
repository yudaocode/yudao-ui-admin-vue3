<template>
  <div>
    <component :is="dvComponent" :style="styleObj" />
  </div>
</template>
<script lang="ts">
// TODO @AI：优化代码；DONE：V2 改成 <script setup>（加载器放在这个普通 script 块里，仍是模块级缓存）；DataV 组件按需动态加载、showtype 对应关系和定位样式不变，去掉没有使用的 data/collapse/setup 副本
// TODO @AI：uncoss
import { defineAsyncComponent } from 'vue'

// DataV 边框/装饰（@kjgl77/datav-vue3，Vue 3 版）只在用到时动态加载，不静态导入、不全局注册。
// 样式 dist/style.css 随同一次动态加载注入（其选择器均以 .dv- 为前缀）。
const asyncComponents = {}
const getDvComponent = (showtype) => {
  // showtype 形如 'dv-decoration-3'，对应 datav-vue3 的具名导出 Decoration3
  const match = /(\d+)$/.exec(showtype || '')
  if (!match) {
    return null
  }
  const exportName = 'Decoration' + match[1]
  if (!asyncComponents[exportName]) {
    asyncComponents[exportName] = defineAsyncComponent(async () => {
      const [mod] = await Promise.all([
        import('@kjgl77/datav-vue3'),
        import('@kjgl77/datav-vue3/dist/style.css')
      ])
      return mod[exportName]
    })
  }
  return asyncComponents[exportName]
}
</script>
<script lang="ts" setup>
defineOptions({ name: 'widgetDecoration' })

const props = defineProps({
  value: Object,
  ispreview: Boolean,
  widgetIndex: {
    type: Number,
    default: 0
  } // 当前组件，在工作区变量widgetInWorkbench中的索引
})

const dvComponent = computed(() => getDvComponent(props.value!.setup.showtype))
const styleObj = computed(() => {
  const optionsStyle = props.value!.position // 样式
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: optionsStyle.width + 'px',
    height: optionsStyle.height + 'px',
    left: optionsStyle.left + 'px',
    top: optionsStyle.top + 'px'
  }
})
</script>
<style scoped lang="scss"></style>
