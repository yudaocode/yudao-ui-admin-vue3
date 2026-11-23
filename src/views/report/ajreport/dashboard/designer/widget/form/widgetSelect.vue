<template>
  <el-radio-group
    class="el-radio-button-custom"
    v-model="selectValue"
    size="default"
    :style="styleObj"
    @change="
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
    :style="styleObj"
    :placeholder="placeholder"
    v-model:value="selectValue"
    :localOptions="options"
    label="label"
    option="value"
    @change="change"
  />
</template>
<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V1 改成 <script setup>，拆分 value、取数、定时刷新和联动走共用的 support/useWidget.ts；动态数据的定时器同一时刻只保留一个（原来联动刷新后会多留一个不清理的定时器），选项、默认值和联动载荷不变
// TODO @AI：uncoss
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'
import AnjiSelect from './AnjiSelect.vue'

defineOptions({ name: 'WidgetSelect' })

const props = defineProps(widgetProps)
const {
  optionsSetup,
  optionsData,
  optionsStyle,
  emitLinkage,
  registerLinkageTarget,
  queryEchartsData,
  startRefresh,
  stopRefresh
} = useWidget(props, { setOptionsData })

const selectValue = ref('')
const options = ref<any>({})
const model = ref('1')

const styleObj = computed(() => ({
  position: props.ispreview ? 'absolute' : 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px',
  background: optionsSetup.value.select_background,
  color: optionsSetup.value.select_color
}))

const placeholder = computed(() => optionsSetup.value.select_text)

/** 选中后向联动目标发送所选的选项 */
const change = (_val, item) => {
  emitLinkage(item) // 联动-源组件逻辑
}

/** 联动目标：按源组件传来的参数重新取选项（原版下拉框没有这个方法，被配成联动目标时会报错） */
function setOptionsData(e, paramsConfig) {
  const data = optionsData.value
  if (data.dataType === 'staticData') return
  data.dynamicData = data.dynamicData || {}
  const myDynamicData = data.dynamicData
  myDynamicData.contextData = myDynamicData.contextData || {}
  if (e && paramsConfig) {
    const keyArr = Object.keys(myDynamicData.contextData)
    paramsConfig.forEach((conf) => {
      if (keyArr.includes(conf.targetKey)) {
        myDynamicData.contextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  stopRefresh()
  selectValue.value = '' // 选项换了，原来选中的值不再有效
  dynamicDataFn(myDynamicData, data.refreshTime)
}

/** 按配置取默认值、展示方式和选项 */
const setOptions = () => {
  selectValue.value = optionsSetup.value.defaultValue
  model.value = optionsSetup.value.model
  if (optionsData.value.dataType === 'staticData') {
    options.value = optionsData.value.staticData
  } else {
    dynamicDataFn(optionsData.value.dynamicData, optionsData.value.refreshTime)
  }
}

/** 动态数据：预览时立即取一次并按刷新时间定时刷新，设计器里只取一次 */
const dynamicDataFn = (val, refreshTime) => {
  if (!val) return
  getEchartData(val)
  if (props.ispreview) {
    startRefresh(() => getEchartData(val), refreshTime)
  }
}

const getEchartData = async (val) => {
  options.value = await queryEchartsData(val)
}

watch(
  () => props.value,
  () => setOptions(),
  { deep: true }
)

onMounted(() => {
  setOptions()
  registerLinkageTarget() // 联动-目标组件逻辑
})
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
