<template>
  <div class="text" :style="styleColor">
    <component :is="'marquee'" behavior="" :direction="styleColor.direction">{{
      styleColor.text
    }}</component>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，取数、定时刷新、联动目标走共用的 support/useWidget.ts；样式、滚动方向和取数结果的显示不变
// TODO @AI：uncoss
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'WidgetMarquee' })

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

const dynamicText = ref<any>(null) // 动态数据取回的文字
const hasDynamicText = ref(false) // 是否已拿到动态文字；动态值本身可能就是 null，不能拿 dynamicText 判断。配置变化时清掉，回到配置里的文字，等重新取数

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color,
  'font-weight': transStyle.value.fontWeight,
  text: hasDynamicText.value
    ? dynamicText.value
    : transStyle.value.joinText === ''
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
  // 模板读 direction，但配置里没有这一项（源同样取不到），保持 undefined，即 marquee 默认的向左滚动
  direction: undefined,
  marqueeSet: transStyle.value.marqueeSet,
  styleColor: transStyle.value.marqueeQuit
}))

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(dynamicData, optionsData.value.refreshTime, (res) => {
      // 数据集无行（或字段映射尚未完成）时不处理，避免 res[0] 为 undefined 抛 TypeError
      if (!res || res.length === 0) return
      dynamicText.value =
        optionsSetup.value.joinText === ''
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
