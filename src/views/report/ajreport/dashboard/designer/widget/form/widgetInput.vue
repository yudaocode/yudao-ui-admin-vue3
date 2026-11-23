<template>
  <el-input
    class="widget-input"
    :style="styleObj"
    v-model="inputValue"
    :placeholder="placeholder"
    @change="change"
  />
</template>
<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V1 改成 <script setup>，属性、拆分 value、联动配置和联动发送走共用的 support/useWidget.ts；样式、占位、默认值同步和联动载荷不变
// TODO @AI：uncoss
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'

/**
 * 输入框。
 * 源里的输入框用旧的 eventBus「eventParams」事件发 {field: 值, assChart}，但配置里没有 field/assChart，
 * 也没有任何组件监听，所以不能联动。这里改接现行的「组件联动」机制（同下拉框）：
 * 输入后按 change（回车或失去焦点）向配置的目标组件发 {value: 输入内容, label: 输入内容}，
 * 目标组件按「参数映射」重新取数。
 */
defineOptions({ name: 'WidgetInput' })

const props = defineProps(widgetProps)
const { optionsSetup, optionsStyle, allComponentLinkage, emitLinkage } = useWidget(props)

const inputValue = ref('')

const styleObj = computed(() => {
  const fontSize = Number(optionsSetup.value.fontSize)
  return {
    position: props.ispreview ? 'absolute' : 'static',
    width: optionsStyle.value.width + 'px',
    height: optionsStyle.value.height + 'px',
    left: optionsStyle.value.left + 'px',
    top: optionsStyle.value.top + 'px',
    background: optionsSetup.value.select_background,
    color: optionsSetup.value.select_color,
    fontSize: (fontSize > 0 ? fontSize : 16) + 'px'
  }
})

const placeholder = computed(() => {
  const text = optionsSetup.value.placeholder
  return text === undefined || text === null ? '请输入内容' : text
})

/** 默认值转成输入框的文字 */
const toInputText = (val) => (val === undefined || val === null ? '' : String(val))

/** 回车或失去焦点：有联动配置时向目标组件发送 {value, label} */
const change = (val) => {
  // 联动-源组件逻辑；设计器里没有联动配置（只在查看器/分享页注入），此时只是普通输入
  const linkage = allComponentLinkage.value && allComponentLinkage.value[props.widgetIndex]
  if (!linkage || !linkage.linkageArr || !linkage.linkageArr.length) return
  emitLinkage({ value: val, label: val })
}

// 默认值变化时同步到输入框（设计器里改配置立即可见）
watch(
  () => optionsSetup.value.defaultValue,
  (val) => {
    inputValue.value = toInputText(val)
  }
)

onMounted(() => {
  inputValue.value = toInputText(optionsSetup.value.defaultValue)
})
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
