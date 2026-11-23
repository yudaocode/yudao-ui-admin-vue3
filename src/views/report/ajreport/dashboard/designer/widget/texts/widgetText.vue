<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<template>
  <div class="text" :style="computedStyleColor">{{ styleColor.text }}</div>
</template>
<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，取数、定时刷新、联动目标走共用的 support/useWidget.ts；样式、拼接文字、条件样式和取数结果的显示不变
// TODO @AI：uncoss
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'WidgetText' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const {
  optionsSetup,
  optionsData,
  objToOne,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const currentDataValue = ref<any>(null) // 动态数据当前值，用于条件判断
const dynamicText = ref<any>(null) // 动态数据取回的文字
const hasDynamicText = ref(false) // 是否已拿到动态文字；动态值本身可能就是 null，不能拿 dynamicText 判断。配置变化时清掉，回到配置里的文字，等重新取数

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color,
  'font-weight': transStyle.value.fontWeight,
  text: hasDynamicText.value
    ? dynamicText.value
    : transStyle.value.joinText === '' || transStyle.value.joinText === undefined
      ? transStyle.value.text
      : transStyle.value.text + transStyle.value.joinText,
  'font-size': transStyle.value.fontSize + 'px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  whiteSpace: transStyle.value.whiteSpace ? 'pre-line' : 'normal',
  lineHeight: transStyle.value.lineHeight + 'px',
  borderColor: transStyle.value.borderColor,
  borderWidth: transStyle.value.borderWidth + 'px',
  borderStyle: transStyle.value.borderStyle,
  borderRadius: transStyle.value.borderRadius + 'px'
}))

/** 根据条件应用样式 */
const getConditionalStyle = () => {
  const setup = optionsSetup.value || {}

  // 如果未启用条件样式或无当前数据值，返回空对象
  if (!setup.useCondition || currentDataValue.value === null) {
    return {}
  }

  // 获取数据值（可能是数字或字符串）
  const value = currentDataValue.value
  const conditionValue = setup.conditionValue

  // 如果条件值为空，对于包含条件应特殊处理
  if (conditionValue === '' || conditionValue === undefined || conditionValue === null) {
    // 对于包含条件，空条件值不应该匹配任何内容
    if (setup.conditionOperator === 'includes') {
      return {}
    }
  }

  // 执行条件判断
  let conditionMet = false

  switch (setup.conditionOperator) {
    case '>':
      conditionMet = Number(value) > Number(conditionValue)
      break
    case '<':
      conditionMet = Number(value) < Number(conditionValue)
      break
    case '=':
    case '==':
      conditionMet = value == conditionValue // 使用非严格相等
      break
    case '>=':
      conditionMet = Number(value) >= Number(conditionValue)
      break
    case '<=':
      conditionMet = Number(value) <= Number(conditionValue)
      break
    case 'includes':
      // 确保非空条件，空字符串不应该匹配任何内容
      conditionMet = conditionValue !== '' && String(value).includes(conditionValue)
      break
    default:
      conditionMet = false
  }

  // 如果条件满足，应用条件样式
  if (conditionMet) {
    return {
      color: setup.conditionTextColor || undefined,
      background: setup.conditionBgColor || undefined,
      'font-weight': setup.conditionFontWeight || undefined,
      'font-style': setup.conditionFontStyle || undefined
    }
  }

  return {}
}

// 合并基础样式和条件样式
const computedStyleColor = computed(() => ({
  ...styleColor.value,
  ...getConditionalStyle()
}))

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(dynamicData, optionsData.value.refreshTime, (res) => {
      // 数据集无行（或字段映射尚未完成）时不处理，避免 res[0] 为 undefined 抛 TypeError
      if (!res || res.length === 0) return
      // 保存当前数据值用于条件判断
      currentDataValue.value = res[0].value
      dynamicText.value =
        optionsSetup.value.joinText === undefined || optionsSetup.value.joinText === ''
          ? res[0].value
          : res[0].value + optionsSetup.value.joinText
      hasDynamicText.value = true
    })
  }
}

watch(
  () => props.value,
  () => {
    hasDynamicText.value = false
    setOptionsData()
  },
  { deep: true }
)

onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
  setOptionsData()
})
</script>

<style scoped lang="scss">
.text {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
