<script lang="ts" setup>
import type {
  DraggablePayload,
  DraggableSnap
} from '@/views/report/ajreport/dashboard/designer/modules/draggable-resizable.vue'

import DraggableResizable from '@/views/report/ajreport/dashboard/designer/modules/draggable-resizable.vue'
import {
  getEntranceBinding,
  getEntranceConfig
} from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

import widgetComponents from '../../components/widgets/registry'

// 渲染组件按注册表本地注册：<component :is="type"> 用保存的 type 按原样、转驼峰、首字母大写匹配
defineOptions({ name: 'Widget', components: widgetComponents })

const props = defineProps<{
  /*
  widget-text widget-marquee widget-href widget-time widget-image widget-slider widget-video widget-table widget-iframe
  widget-linechart widget-barlinechart widget-piechart widget-hollow-piechart widget-funnel widget-gauge widget-china-map
  */
  index?: number // 当前组件，在工作区变量widgetInWorkbench中的索引
  type?: string
  bigscreen?: Record<string, any> // 设计器会传入；声明后不会落到根元素上成为 DOM 属性
  value?: Record<string, any>
  step?: number
  snap?: DraggableSnap // 设计器开启吸附对齐时传入
  externalMove?: boolean // 由设计器整组拖动（编组成员、含编组的选中），自己不随鼠标移动
}>()
// 设计器以 v-model:value 绑定，update:value、input 声明保留（本组件不发出）
const emit = defineEmits<{
  'update:value': [value: Record<string, any>]
  input: [value: Record<string, any>]
  onActivated: [payload: DraggablePayload]
}>()

const draggable = ref<InstanceType<typeof DraggableResizable>>()

const widgetsWidth = computed(() => props.value!.position.width)
const widgetsHeight = computed(() => props.value!.position.height)
const widgetsLeft = computed(() => props.value!.position.left)
const widgetsTop = computed(() => props.value!.position.top)
const widgetDisabled = computed(() => props.value!.position.disabled || false)

// ========== 入场动画预览 ==========

// 设计器不在打开、拖动、缩放时播放；入场配置（类型、时长、延迟、循环）变化时播放一遍，循环也只播一遍
const entranceConfig = computed(() => getEntranceConfig(props.value?.setup))
const entrancePlaying = ref(false)
const entranceBinding = computed(() =>
  getEntranceBinding(entranceConfig.value, entrancePlaying.value, true)
)
let entranceTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => JSON.stringify(entranceConfig.value),
  async (next, prev) => {
    if (next === prev) {
      return
    }
    if (entranceTimer) {
      clearTimeout(entranceTimer)
    }
    entranceTimer = null
    entrancePlaying.value = false
    const config = entranceConfig.value
    if (!config) {
      return
    }
    await nextTick()
    // 先去掉 class 并读一次布局，再加回：同类型改时长等也能重新播放
    void draggable.value?.$el?.offsetWidth
    entrancePlaying.value = true
    entranceTimer = setTimeout(
      () => {
        entranceTimer = null
        entrancePlaying.value = false
      },
      config.delay + config.duration + 50
    )
  }
)

/** 激活 / 取消激活选中框（设计器点选、框选、对齐、复制时调用） */
function setActive(val: boolean) {
  draggable.value!.setActive(val)
}

/** 拖动、缩放、方向键微调结束：把新位置交给设计器，并保持激活 */
function handleBlur({ index, left, top, width, height }: DraggablePayload) {
  emit('onActivated', { index, left, top, width, height })
  setActive(true)
}

/** 选中后可直接用方向键微调（复制后定位到新组件时调用） */
function focusKeyboard() {
  draggable.value!.focusKeyboard()
}

/** 卸载 */
onBeforeUnmount(() => {
  if (entranceTimer) {
    clearTimeout(entranceTimer)
  }
})

/** 设计器经模板引用读取：value（位置、widgetId）、setActive、focusKeyboard；$el 仍是根节点（DraggableResizable 的根 div） */
defineExpose({ value: toRef(props, 'value'), setActive, focusKeyboard })
</script>

<template>
  <draggable-resizable
    :step="step"
    :width="widgetsWidth"
    :height="widgetsHeight"
    :disabled="widgetDisabled"
    :left="widgetsLeft"
    :top="widgetsTop"
    ref="draggable"
    :index="index"
    :snap="snap"
    :external-move="externalMove"
    @blur="handleBlur"
  >
    <!-- 入场动画预览：改入场配置时在组件根元素上播放一遍（见 entranceBinding） -->
    <component :is="type" :widget-index="index" :value="value" v-bind="entranceBinding" />
  </draggable-resizable>
</template>
