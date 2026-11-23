<template>
  <div>
    <component :is="dvComponent" :style="styleObj" />
  </div>
</template>
<script>
// TODO @AI：优化代码；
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

export default {
  name: 'widgetDecoration',
  components: {},
  emits: [],
  data() {
    return {
      optionsStyle: {} // 样式
    }
  },
  props: {
    value: Object,
    ispreview: Boolean,
    widgetIndex: {
      type: Number,
      default: 0
    } // 当前组件，在工作区变量widgetInWorkbench中的索引
  },
  watch: {
    value: {
      handler(val) {
        this.optionsStyle = val.position
        this.optionsData = val.data
        this.optionsCollapse = val.collapse
        this.optionsSetup = val.setup
      },
      deep: true,
      immediate: true
    }
  },
  computed: {
    dvComponent() {
      return getDvComponent(this.value.setup.showtype)
    },
    styleObj() {
      return {
        position: this.ispreview ? 'absolute' : 'static',
        width: this.optionsStyle.width + 'px',
        height: this.optionsStyle.height + 'px',
        left: this.optionsStyle.left + 'px',
        top: this.optionsStyle.top + 'px'
      }
    }
  }
}
</script>
<style scoped lang="scss"></style>
