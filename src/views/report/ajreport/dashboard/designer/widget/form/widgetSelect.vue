<template>
  <el-radio-group
    class="el-radio-button-custom"
    ref="select"
    v-model="selectValue"
    size="default"
    :style="styleObj"
    @[eventChange]="
      (val) =>
        change(
          val,
          options.find((item) => item.value === val)
        )
    "
    v-if="model === '2'"
  >
    <el-radio-button v-for="item in options" :key="item.value" :value="item.value">{{
      item.label
    }}</el-radio-button>
  </el-radio-group>
  <anji-select
    v-else
    class="select"
    ref="select"
    :style="styleObj"
    :placeholder="placeholder"
    v-model:value="selectValue"
    :localOptions="options"
    label="label"
    option="value"
    @[eventChange]="(val, item) => change(val, item)"
  />
</template>
<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import {
  originWidgetLinkageLogic,
  targetWidgetLinkageLogic
} from '@/views/report/ajreport/dashboard/designer/linkageLogic'
import { designerStore } from '@/views/report/ajreport/dashboard/designer/support/store'
import widgetMixin from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'
import AnjiSelect from './AnjiSelect.vue'

export default {
  name: 'WidgetSelect',
  components: { AnjiSelect },
  mixins: [widgetMixin],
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
      selectValue: '',
      optionsStyle: {},
      optionsData: {},
      optionsSetup: {},
      options: {},
      flagInter: null,
      model: '1'
    }
  },
  computed: {
    styleObj() {
      return {
        position: this.ispreview ? 'absolute' : 'static',
        width: this.optionsStyle.width + 'px',
        height: this.optionsStyle.height + 'px',
        left: this.optionsStyle.left + 'px',
        top: this.optionsStyle.top + 'px',
        background: this.optionsSetup.select_background,
        color: this.optionsSetup.select_color
      }
    },
    placeholder() {
      return this.optionsSetup.select_text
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
        this.optionsSetup = val.setup
        this.optionsData = val.data
        this.optionsStyle = val.position
        this.setOptions()
      },
      deep: true
    }
  },
  mounted() {
    this.optionsSetup = this.value.setup
    this.optionsData = this.value.data
    this.optionsStyle = this.value.position
    this.setOptions()

    targetWidgetLinkageLogic(this) // 联动-目标组件逻辑
  },
  beforeUnmount() {
    clearInterval(this.flagInter) // 卸载时清理动态数据刷新定时器
  },
  methods: {
    change(event, item) {
      originWidgetLinkageLogic(this, true, {
        currentData: item
      }) // 联动-源组件逻辑
    },
    // 联动目标：按源组件传来的参数重新取选项（原版下拉框没有这个方法，被配成联动目标时会报错）
    setOptionsData(e, paramsConfig) {
      const optionsData = this.optionsData
      if (optionsData.dataType === 'staticData') return
      optionsData.dynamicData = optionsData.dynamicData || {}
      const myDynamicData = optionsData.dynamicData
      myDynamicData.contextData = myDynamicData.contextData || {}
      if (e && paramsConfig) {
        const keyArr = Object.keys(myDynamicData.contextData)
        paramsConfig.forEach((conf) => {
          if (keyArr.includes(conf.targetKey)) {
            myDynamicData.contextData[conf.targetKey] = e[conf.originKey]
          }
        })
      }
      clearInterval(this.flagInter)
      this.selectValue = '' // 选项换了，原来选中的值不再有效
      this.dynamicDataFn(myDynamicData, optionsData.refreshTime)
    },
    setOptions() {
      const optionsData = this.optionsData
      const optionsSetup = this.optionsSetup
      this.selectValue = optionsSetup.defaultValue
      this.model = optionsSetup.model
      return optionsData.dataType === 'staticData'
        ? this.staticData(optionsData.staticData)
        : this.dynamicDataFn(optionsData.dynamicData, optionsData.refreshTime)
    },
    staticData(data) {
      this.options = data
    },
    //动态数据字典解析
    dynamicDataFn(val, refreshTime) {
      if (!val) return
      if (this.ispreview) {
        this.getEchartData(val)
        this.flagInter = setInterval(() => {
          this.getEchartData(val)
        }, refreshTime)
      } else {
        this.getEchartData(val)
      }
    },
    getEchartData(val) {
      const data = this.queryEchartsData(val)
      data.then((res) => {
        this.renderingFn(res)
      })
    },
    renderingFn(val) {
      this.options = val
    }
  }
}
</script>
<style scoped lang="scss">
.select {
  :deep(.el-select) {
    height: 100%;

    .el-select__wrapper {
      height: 100%;
      color: inherit;
      background: inherit;
    }

    .el-select__placeholder {
      font-family: sans-serif;
      font-size: 16px;
      font-weight: normal;
      color: inherit;
    }

    .el-select__selected-item {
      color: inherit;
    }
  }
}

.el-radio-button-custom {
  display: flex;
  flex-direction: row;

  :deep(.el-radio-button) {
    height: 100% !important;
    flex: 1;
  }

  :deep(.el-radio-button__inner) {
    display: flex;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
    font-size: 16px;
    color: inherit;
    background: inherit;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    color: #fff !important;
    background-color: #40a0ffb3 !important;
    border: 1px solid #fff !important;
  }
}
</style>
