<template>
  <el-input
    ref="input"
    class="widget-input"
    :style="styleObj"
    v-model="inputValue"
    :placeholder="placeholder"
    @[eventChange]="change"
  />
</template>
<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import { originWidgetLinkageLogic } from '@/views/report/ajreport/dashboard/designer/linkageLogic'
import { designerStore } from '@/views/report/ajreport/dashboard/designer/support/store'

/**
 * 输入框。
 * 源里的输入框用旧的 eventBus「eventParams」事件发 {field: 值, assChart}，但配置里没有 field/assChart，
 * 也没有任何组件监听，所以不能联动。这里改接现行的「组件联动」机制（同下拉框）：
 * 输入后按 change（回车或失去焦点）向配置的目标组件发 {value: 输入内容, label: 输入内容}，
 * 目标组件按「参数映射」重新取数。
 */
export default {
  name: 'WidgetInput',
  props: {
    value: Object,
    ispreview: Boolean,
    widgetIndex: {
      type: Number,
      default: 0
    }
  },
  data() {
    return {
      inputValue: '',
      optionsStyle: {},
      optionsData: {},
      optionsSetup: {}
    }
  },
  computed: {
    styleObj() {
      const fontSize = Number(this.optionsSetup.fontSize)
      return {
        position: this.ispreview ? 'absolute' : 'static',
        width: this.optionsStyle.width + 'px',
        height: this.optionsStyle.height + 'px',
        left: this.optionsStyle.left + 'px',
        top: this.optionsStyle.top + 'px',
        background: this.optionsSetup.select_background,
        color: this.optionsSetup.select_color,
        fontSize: (fontSize > 0 ? fontSize : 16) + 'px'
      }
    },
    placeholder() {
      const text = this.optionsSetup.placeholder
      return text === undefined || text === null ? '请输入内容' : text
    },
    eventChange() {
      return 'change'
    },
    allComponentLinkage() {
      return designerStore.state.designer.allComponentLinkage
    }
  },
  watch: {
    value: {
      handler(val) {
        this.applyValue(val)
      },
      deep: true
    },
    // 默认值变化时同步到输入框（设计器里改配置立即可见）
    'optionsSetup.defaultValue'(val) {
      this.inputValue = val === undefined || val === null ? '' : String(val)
    }
  },
  mounted() {
    this.applyValue(this.value)
    const defaultValue = this.optionsSetup.defaultValue
    this.inputValue =
      defaultValue === undefined || defaultValue === null ? '' : String(defaultValue)
  },
  methods: {
    applyValue(val) {
      this.optionsSetup = val.setup || {}
      this.optionsData = val.data || {}
      this.optionsStyle = val.position || {}
    },
    change(val) {
      // 联动-源组件逻辑；设计器里没有联动配置（只在查看器/分享页注入），此时只是普通输入
      const linkage = this.allComponentLinkage && this.allComponentLinkage[this.widgetIndex]
      if (!linkage || !linkage.linkageArr || !linkage.linkageArr.length) return
      originWidgetLinkageLogic(this, true, {
        currentData: { value: val, label: val }
      })
    }
  }
}
</script>
<style scoped lang="scss">
.widget-input {
  :deep(.el-input__wrapper) {
    height: 100%;
    color: inherit;
    background: inherit;
  }

  :deep(.el-input__inner) {
    height: 100%;
    font-size: inherit;
    color: inherit;

    &::placeholder {
      color: inherit;
      opacity: 0.6;
    }
  }
}
</style>
