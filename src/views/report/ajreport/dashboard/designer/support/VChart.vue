<!--
 * @Descripttion: 替代 vue-echarts 的 <v-chart>（行为对齐 vue-echarts 6）
 *   - 用 AJ 自己的 echarts 入口（support/echarts.js）和 v5 兼容主题 init
 *   - ECharts 实例不放进响应式数据；this.$refs.xxx.chart 即实例，可直接 .on('click', ...)
 *   - option 引用变化时整体替换（notMerge），深层变化时合并
 *   - autoresize 基于 ResizeObserver
 *   - 对外暴露 chart、resize()、setOption()、clear()
-->
<!-- TODO @AI：可以使用 V6 简化这个。。。 -->
<template>
  <div ref="root" class="echarts">
    <div ref="inner" class="vue-echarts-inner"></div>
  </div>
</template>

<script>
import { shallowRef, toRaw } from 'vue'
import {
  echarts,
  ECHARTS_THEME
} from '@/views/report/ajreport/dashboard/designer/support/echarts'

export default {
  name: 'VChart',
  props: {
    // ECharts 选项
    option: Object,
    // 主题，默认 v5 兼容主题
    theme: {
      type: [Object, String],
      default: ECHARTS_THEME
    },
    // echarts.init 的第三个参数
    initOptions: Object,
    // setOption 的第二个参数
    updateOptions: Object,
    // 图表联动分组
    group: String,
    // 随容器大小自动 resize：true，或 { throttle: 毫秒 }
    autoresize: [Boolean, Object]
  },
  setup() {
    // 实例放 shallowRef：既能通过 this.chart / $refs.xxx.chart 取到，又不会被转成响应式代理
    const chart = shallowRef(null)
    return { chart }
  },
  watch: {
    option: {
      deep: true,
      handler(option, oldOption) {
        if (!option) return
        if (!this.chart) {
          this.init()
          return
        }
        // 引用变化：整体替换；同一个对象的深层变化：合并
        this.chart.setOption(toRaw(option), {
          notMerge: option !== oldOption,
          ...this.updateOptions
        })
      }
    },
    theme() {
      this.reinit()
    },
    initOptions: {
      deep: true,
      handler() {
        this.reinit()
      }
    },
    group(val) {
      if (this.chart) this.chart.group = val
    },
    autoresize() {
      this.setupAutoresize()
    }
  },
  mounted() {
    this.init()
  },
  beforeUnmount() {
    this.cleanup()
  },
  methods: {
    init() {
      const el = this.$refs.inner
      if (!el || this.chart) return
      const instance = echarts.init(el, this.theme, this.initOptions || {})
      this.chart = instance
      if (this.group) {
        instance.group = this.group
      }
      this.setupAutoresize()
      const commit = () => {
        if (this.option && this.chart === instance && !instance.isDisposed()) {
          instance.setOption(toRaw(this.option), this.updateOptions || {})
        }
      }
      if (this.autoresize) {
        this.$nextTick(() => {
          this.resize()
          commit()
        })
      } else {
        commit()
      }
    },
    reinit() {
      this.cleanup()
      this.init()
    },
    cleanup() {
      this.teardownAutoresize()
      if (this.chart) {
        this.chart.dispose()
        this.chart = null
      }
    },
    setupAutoresize() {
      this.teardownAutoresize()
      if (!this.autoresize || !this.$refs.inner || typeof ResizeObserver === 'undefined') return
      const throttle = (typeof this.autoresize === 'object' && this.autoresize.throttle) || 100
      const state = { timer: null, lastRun: 0 }
      const run = () => {
        state.lastRun = Date.now()
        state.timer = null
        this.resize()
      }
      const observer = new ResizeObserver(() => {
        const wait = throttle - (Date.now() - state.lastRun)
        if (wait <= 0) {
          run()
        } else if (!state.timer) {
          state.timer = setTimeout(run, wait)
        }
      })
      observer.observe(this.$refs.inner)
      this.resizeCleanup = () => {
        observer.disconnect()
        if (state.timer) clearTimeout(state.timer)
      }
    },
    teardownAutoresize() {
      if (this.resizeCleanup) {
        this.resizeCleanup()
        this.resizeCleanup = null
      }
    },
    // ========== 对外方法 ==========
    resize(opts) {
      if (this.chart && !this.chart.isDisposed()) {
        this.chart.resize(opts)
      }
    },
    setOption(option, updateOptions) {
      if (!this.chart) {
        this.init()
      }
      if (this.chart) {
        this.chart.setOption(toRaw(option), updateOptions || {})
      }
    },
    clear() {
      if (this.chart && !this.chart.isDisposed()) {
        this.chart.clear()
      }
    },
    dispose() {
      this.cleanup()
    },
    getOption() {
      return this.chart ? this.chart.getOption() : undefined
    },
    dispatchAction(payload) {
      if (this.chart) this.chart.dispatchAction(payload)
    },
    getDataURL(opts) {
      return this.chart ? this.chart.getDataURL(opts) : undefined
    }
  }
}
// TODO @AI：unocss；
</script>

<style scoped lang="scss">
.echarts {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.vue-echarts-inner {
  width: auto !important;
  height: auto !important;
  min-width: 0;
  flex-grow: 1;
}
</style>
