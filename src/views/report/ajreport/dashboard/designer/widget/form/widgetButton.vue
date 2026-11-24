<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 !-->
<template>
  <div class="button">
    <el-button
      :style="{
        position: styleColor.position,
        width: styleColor.width,
        height: styleColor.height,
        left: styleColor.left,
        right: styleColor.right,
        top: styleColor.top,
        color: styleColor.color,
        borderRadius: styleColor.borderRadius,
        'line-height': styleColor['line-height'],
        'text-align': styleColor['text-align'],
        'font-weight': styleColor['font-weight'],
        'font-size': styleColor['font-size'],
        'letter-spacing': styleColor['letter-spacing'],
        'background-color': styleColor['background-color'],
        display: styleColor.display
      }"
      @click="click"
    >
      {{ styleColor.text }}
    </el-button>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V1 改成 <script setup>，拆分 value 和联动走共用的 support/useWidget.ts；去掉调试输出和对不存在的定时器的清理，样式、必填校验和联动载荷不变
// TODO @AI：uncoss；DONE：U1 删除空样式块；按钮的位置、宽高、颜色等来自配置，仍是内联样式
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'WidgetButton' })

const props = defineProps(widgetProps)
const { optionsData, emitLinkage, registerLinkageTarget, objToOne } = useWidget(props, {
  setOptionsData,
  setFormData
})
const message = useMessage()

const formData = reactive<Record<string, any>>({}) // 要提交的参数表单

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: props.ispreview ? 'relative' : 'static',
  color: transStyle.value.color,
  text: transStyle.value.text || '按钮',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  borderRadius: transStyle.value.isBorderRadius ? transStyle.value.borderRadius + 'px' : '0px',
  'text-align': transStyle.value.textAlign,
  'font-weight': transStyle.value.fontWeight || '600',
  'font-size': transStyle.value.fontSize + 'px' || '12px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  'background-color': transStyle.value.backgroundColor || 'rgba(115,170,229,.5)',
  display:
    transStyle.value.hideLayer === undefined
      ? 'block'
      : transStyle.value.hideLayer
        ? 'none'
        : 'block'
}))

/** 被配成联动目标时，登记要提交的参数（初始为空，即必填） */
function setFormData(paramConfig) {
  paramConfig.forEach((item) => {
    formData[item.targetKey] = ''
  })
}

/** 点击：参数都填了才向联动目标发送整个表单 */
const click = () => {
  const needInputAll = Object.keys(formData).some(
    (key) => formData[key] === null || formData[key] === ''
  )
  if (needInputAll) {
    message.error('请填写所有必填字段')
    return
  }
  emitLinkage(formData) // 联动-源组件逻辑
}

/** 联动目标：把源组件传来的参数记到取数参数和表单里 */
function setOptionsData(e, paramsConfig) {
  const data = optionsData.value // 数据类型 静态 or 动态
  // 联动接收者逻辑开始
  data.dynamicData = data.dynamicData || {} // 兼容 dynamicData undefined
  const myDynamicData = data.dynamicData
  if (e && data.dataType !== 'staticData' && Object.keys(myDynamicData.contextData).length) {
    const keyArr = Object.keys(myDynamicData.contextData)
    paramsConfig.forEach((conf) => {
      if (keyArr.includes(conf.targetKey)) {
        myDynamicData.contextData[conf.targetKey] = e[conf.originKey]
        formData[conf.targetKey] = e[conf.originKey] //把参数设置到FormData
      }
    })
  }
  //这里，button按钮是要通过【按钮】联动触发其他组件，本身没有要展示的动态数据，所以无需执行 dynamicDataFn
}

onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
})
</script>
