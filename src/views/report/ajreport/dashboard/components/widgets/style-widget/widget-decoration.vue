<script lang="ts">
import { defineAsyncComponent } from 'vue'

// DataV 边框/装饰（@kjgl77/datav-vue3，Vue 3 版）只在用到时动态加载，不静态导入、不全局注册。
// 样式 dist/style.css 随同一次动态加载注入（其选择器均以 .dv- 为前缀）。
const asyncComponents = {}

/** 按 showtype 加载 DataV 装饰组件 */
function getDvComponent(showtype) {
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
defineOptions({ name: 'WidgetDecoration' })

const props = withDefaults(
  defineProps<{
    value?: Record<string, any>
    ispreview?: boolean
    widgetIndex?: number // 当前组件，在工作区变量widgetInWorkbench中的索引
  }>(),
  {
    widgetIndex: 0
  }
)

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

<template>
  <div>
    <component :is="dvComponent" :style="styleObj" />
  </div>
</template>
