<script lang="ts" setup>
import { PropType } from 'vue'

import { isNumber } from '@/utils'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'CountTo' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('count-to')

// 原生运行时 props 声明（上游已移除 propTypes），默认值不变，保留 decimals >= 0 的运行时校验
const props = defineProps({
  startVal: { type: Number, default: 0 }, // 开始播放值
  endVal: { type: Number, default: 2021 }, // 最终值
  duration: { type: Number, default: 3000 }, // 动画时长
  autoplay: { type: Boolean, default: true }, // 是否自动播放动画, 默认播放
  decimals: { type: Number, default: 0, validator: (value: number) => value >= 0 }, // 显示的小数位数, 默认不显示小数
  decimal: { type: String, default: '.' }, // 小数分隔符号, 默认为点
  separator: { type: String, default: ',' }, // 数字每三位的分隔符, 默认为逗号
  prefix: { type: String, default: '' }, // 前缀, 数值前面显示的内容
  suffix: { type: String, default: '' }, // 后缀, 数值后面显示的内容
  useEasing: { type: Boolean, default: true }, // 是否使用缓动效果, 默认启用
  easingFn: {
    type: Function as PropType<(t: number, b: number, c: number, d: number) => number>,
    default(t: number, b: number, c: number, d: number) {
      return (c * (-Math.pow(2, (-10 * t) / d) + 1) * 1024) / 1023 + b
    } // 缓动函数
  }
})

const emit = defineEmits<{
  mounted: []
  callback: []
}>()

/** 按小数位、分隔符和前后缀格式化数字 */
function formatNumber(num: number | string) {
  const { decimals, decimal, separator, suffix, prefix } = props
  num = Number(num).toFixed(decimals)
  num += ''
  const x = num.split('.')
  let x1 = x[0]
  const x2 = x.length > 1 ? decimal + x[1] : ''
  const rgx = /(\d+)(\d{3})/
  if (separator && !isNumber(separator)) {
    while (rgx.test(x1)) {
      x1 = x1.replace(rgx, '$1' + separator + '$2')
    }
  }
  return prefix + x1 + x2 + suffix
}

const state = reactive<{
  localStartVal: number
  printVal: number | null
  displayValue: string
  paused: boolean
  localDuration: number | null
  startTime: number | null
  timestamp: number | null
  rAF: any
  remaining: number | null
}>({
  localStartVal: props.startVal,
  displayValue: formatNumber(props.startVal),
  printVal: null,
  paused: false,
  localDuration: props.duration,
  startTime: null,
  timestamp: null,
  remaining: null,
  rAF: null
})

const displayValue = toRef(state, 'displayValue')

const getCountDown = computed(() => props.startVal > props.endVal)

watch([() => props.startVal, () => props.endVal], () => {
  if (props.autoplay) {
    start()
  }
})

/** 从起始值开始计数动画 */
function start() {
  const { startVal, duration } = props
  state.localStartVal = startVal
  state.startTime = null
  state.localDuration = duration
  state.paused = false
  pause()
  state.rAF = requestAnimationFrame(count)
}

/** 切换暂停和继续 */
function pauseResume() {
  if (state.paused) {
    resume()
    state.paused = false
  } else {
    pause()
    state.paused = true
  }
}

function pause() {
  if (state.rAF) {
    cancelAnimationFrame(state.rAF)
  }
  state.rAF = null
}

function resume() {
  state.startTime = null
  state.localDuration = +(state.remaining as number)
  state.localStartVal = +(state.printVal as number)
  pause()
  state.rAF = requestAnimationFrame(count)
}

function reset() {
  state.startTime = null
  pause()
  state.displayValue = formatNumber(props.startVal)
}

/** 逐帧计算并更新当前显示值 */
function count(timestamp: number) {
  const { useEasing, easingFn, endVal } = props
  if (!state.startTime) {
    state.startTime = timestamp
  }
  state.timestamp = timestamp
  const progress = timestamp - state.startTime
  state.remaining = (state.localDuration as number) - progress
  if (useEasing) {
    if (unref(getCountDown)) {
      state.printVal =
        state.localStartVal -
        easingFn(progress, 0, state.localStartVal - endVal, state.localDuration as number)
    } else {
      state.printVal = easingFn(
        progress,
        state.localStartVal,
        endVal - state.localStartVal,
        state.localDuration as number
      )
    }
  } else {
    if (unref(getCountDown)) {
      state.printVal =
        state.localStartVal -
        (state.localStartVal - endVal) * (progress / (state.localDuration as number))
    } else {
      state.printVal =
        state.localStartVal +
        (endVal - state.localStartVal) * (progress / (state.localDuration as number))
    }
  }
  if (unref(getCountDown)) {
    state.printVal = state.printVal < endVal ? endVal : state.printVal
  } else {
    state.printVal = state.printVal > endVal ? endVal : state.printVal
  }
  state.displayValue = formatNumber(state.printVal!)
  if (progress < (state.localDuration as number)) {
    state.rAF = requestAnimationFrame(count)
  } else {
    emit('callback')
  }
}

/** 初始化 */
onMounted(() => {
  if (props.autoplay) {
    start()
  }
  emit('mounted')
})

/** 卸载 */
onBeforeUnmount(pause)

defineExpose({
  pauseResume,
  reset,
  start,
  pause
})
</script>

<template>
  <span :class="prefixCls">
    {{ displayValue }}
  </span>
</template>
