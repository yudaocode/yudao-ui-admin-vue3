<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { looseEqual } from '@/views/report/ajreport/utils'

defineOptions({ name: 'WidgetText' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup,
  optionsData,
  optionsStyle,
  registerLinkageTarget,
  stopRefresh,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const currentDataValue = ref<any>(null) // 动态数据当前值，用于条件判断
const dynamicText = ref<any>(null) // 动态数据取回的文字
const hasDynamicText = ref(false) // 是否已拿到动态文字；动态值本身可能就是 null，不能拿 dynamicText 判断。配置变化时清掉，回到配置里的文字，等重新取数

// 样式只取配置（setup）和坐标（position），坐标在后、同名时优先，同原来的顺序；不含数据（data），静态数据里的同名键不影响样式
const transStyle = computed(() => ({ ...optionsSetup.value, ...optionsStyle.value }))

const isDynamicData = computed(() => optionsData.value.dataType === 'dynamicData') // 当前数据来源是否为动态数据：只有动态数据才用取数结果（文字、条件判断的值）

/** 拖入组件时 data.staticData 的初值（见 widget-text.ts）；已保存的报表大多是这个值，按未配置处理 */
const DEFAULT_STATIC_DATA = '文本框'

/**
 * 生效的静态数据：数据类型为静态数据，且 staticData 不是 undefined、null、空串或初值时生效，0、false 照常显示；
 * 不生效时为 undefined，仍显示「文本内容」，只配置了文本内容的原报表不变。
 * 从 optionsData 取：objToOne 会把对象值拆散
 */
const staticData = computed(() => {
  const data = optionsData.value
  const value = data.staticData
  if (data.dataType !== 'staticData' || value === undefined || value === null) {
    return undefined
  }
  return value === '' || value === DEFAULT_STATIC_DATA ? undefined : value
})

const configText = computed(() => {
  const value = staticData.value
  const text =
    value === undefined
      ? transStyle.value.text
      : typeof value === 'object'
        ? JSON.stringify(value)
        : value
  return transStyle.value.joinText === '' || transStyle.value.joinText === undefined
    ? text
    : text + transStyle.value.joinText
}) // 配置的文字：静态数据生效时取它（对象、数组按 JSON 文本），否则取「文本内容」；有拼接内容时追加在后面

const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color,
  'font-weight': transStyle.value.fontWeight,
  // 当前数据来源是动态数据时才显示取数结果；切到静态后，切换前尚未返回的动态取数不覆盖配置的文字
  text: isDynamicData.value && hasDynamicText.value ? dynamicText.value : configText.value,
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
function getConditionalStyle() {
  const setup = optionsSetup.value || {}

  // 获取数据值（可能是数字或字符串）：动态数据取当前取数值，静态数据取生效的静态数据
  const value = isDynamicData.value ? currentDataValue.value : staticData.value

  // 如果未启用条件样式或无当前数据值，返回空对象
  if (!setup.useCondition || value === null || value === undefined) {
    return {}
  }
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
      conditionMet = looseEqual(value, conditionValue) // 使用非严格相等（同 ==）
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

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(getDynamicData(), optionsData.value.refreshTime, (res) => {
      // 数据集无行时回到配置里的文字，不保留上一次的结果：如联动源清空后，按空条件查不到数据，不能仍显示之前选中项的文字。
      // 同时避免 res[0] 为 undefined 抛 TypeError
      if (!res || res.length === 0) {
        currentDataValue.value = null
        hasDynamicText.value = false
        return
      }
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

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
  setOptionsData()
})
</script>

<template>
  <div class="wh-full overflow-hidden" :style="computedStyleColor">{{ styleColor.text }}</div>
</template>
