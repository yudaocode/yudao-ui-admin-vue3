<script lang="ts" setup>
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import AnjiSelect from './anji-select.vue'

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

const EMPTY_LINKAGE_MESSAGE = { label: '', value: '' } // 清空时发给联动目标的空值（下拉框发送的键为 label、value）

/** 选中后向联动目标发送所选的选项；清空时发送空值，下游（含收条件的按钮）同步清掉 */
function change(val, item) {
  const cleared = val === undefined || val === null || val === ''
  emitLinkage(cleared ? EMPTY_LINKAGE_MESSAGE : item) // 联动-源组件逻辑
}

// 联动收到的取数参数，只保存在本组件运行时：不写回 props，避免触发配置 watch 再取一次数；
// 之后配置变化、定时刷新取数时继续叠加最新的联动条件
const linkageContextData: Record<string, any> = {}

/** 取数参数：配置的 dynamicData，contextData 叠加联动收到的值（只覆盖已有的键） */
function getDynamicData() {
  const dynamicData = optionsData.value.dynamicData
  if (!dynamicData) {
    return dynamicData
  }
  const contextData = { ...dynamicData.contextData }
  Object.keys(linkageContextData).forEach((key) => {
    if (key in contextData) {
      contextData[key] = linkageContextData[key]
    }
  })
  return {
    ...dynamicData,
    contextData
  }
}

/** 联动目标：按源组件传来的参数重新取选项，并清空已选的值 */
function setOptionsData(e, paramsConfig) {
  const data = optionsData.value
  if (data.dataType === 'staticData') {
    return
  }
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  stopRefresh()
  // 选项换了，原来选中的值不再有效；之前有选中值时同时通知下游清空
  const hadValue = selectValue.value !== '' && selectValue.value != null
  selectValue.value = ''
  if (hadValue) {
    emitLinkage(EMPTY_LINKAGE_MESSAGE)
  }
  dynamicDataFn(getDynamicData(), data.refreshTime)
}

/** 按配置取默认值、展示方式和选项 */
function setOptions() {
  selectValue.value = optionsSetup.value.defaultValue
  model.value = optionsSetup.value.model
  if (optionsData.value.dataType === 'staticData') {
    options.value = optionsData.value.staticData
  } else {
    dynamicDataFn(getDynamicData(), optionsData.value.refreshTime)
  }
}

/** 动态数据：预览时立即取一次并按刷新时间定时刷新，设计器里只取一次 */
function dynamicDataFn(val, refreshTime) {
  if (!val) {
    return
  }
  getEchartData(val)
  if (props.ispreview) {
    startRefresh(() => getEchartData(val), refreshTime)
  }
}

/** 查询下拉选项 */
async function getEchartData(val) {
  options.value = await queryEchartsData(val)
}

watch(
  () => props.value,
  () => setOptions(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  setOptions()
  registerLinkageTarget() // 联动-目标组件逻辑
})
</script>

<template>
  <ElRadioGroup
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
    <ElRadioButton v-for="item in options" :key="item.value" :value="item.value">
      {{ item.label }}
    </ElRadioButton>
  </ElRadioGroup>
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
