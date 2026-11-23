<template>
  <div class="text" :style="styleColor">{{ timestr }}</div>
</template>
<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，objToOne 直接用 support/widgetMixin.js 导出的纯函数；去掉每次计算样式时的调试输出，时间格式、每秒刷新和卸载清理不变
// TODO @AI：uncoss
import { objToOne } from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

defineOptions({ name: 'WidgetTime' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})

const timestr = ref<string | undefined>('')
let timer: ReturnType<typeof setInterval> | null = null

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color || '#fff',
  text: transStyle.value.text || '文本框',
  'font-size': transStyle.value.fontSize + 'px' || '30px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'font-weight': transStyle.value.fontWeight,
  'text-align': transStyle.value.textAlign,
  display:
    transStyle.value.hideLayer == undefined
      ? 'block'
      : transStyle.value.hideLayer
        ? 'none'
        : 'block',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))

const formatFunction = (date: Date, fmt: string) => {
  if (/(y+)/.test(fmt)) {
    fmt = fmt.replace(RegExp.$1, (date.getFullYear() + '').substr(4 - RegExp.$1.length))
  }
  const o = {
    'M+': date.getMonth() + 1, // 月份
    'd+': date.getDate(), // 日
    'h+': date.getHours(), // 小时
    'm+': date.getMinutes(), // 分
    's+': date.getSeconds(), // 秒
    'q+': Math.floor((date.getMonth() + 3) / 3), // 季度
    S: date.getMilliseconds() // 毫秒
  }
  for (const k in o) {
    if (new RegExp('(' + k + ')').test(fmt)) {
      fmt = fmt.replace(
        RegExp.$1,
        RegExp.$1.length == 1 ? o[k] : ('00' + o[k]).substr(('' + o[k]).length)
      )
    }
  }
  return fmt
}

const check = (val: number) => (val < 10 ? '0' + val : val)

const formatWeek = (date: Date, fmt: string) => {
  const year = date.getFullYear()
  const month = check(date.getMonth() + 1)
  const day = check(date.getDate())
  const hours = check(date.getHours())
  const minutes = check(date.getMinutes())
  const seconds = check(date.getSeconds())
  const dayCycle = ' 星期' + ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
  if (fmt == 'year-week') {
    return year + '-' + month + '-' + day + dayCycle
  } else if (fmt == 'year-h-m-week') {
    return year + '-' + month + '-' + day + ' ' + hours + ':' + minutes + dayCycle
  } else if (fmt == 'year-h-m-s-week') {
    return year + '-' + month + '-' + day + ' ' + hours + ':' + minutes + ':' + seconds + dayCycle
  } else if (fmt == 'week') {
    return dayCycle
  }
}

const displayTime = () => {
  const timeFormat = transStyle.value.timeFormat
  timestr.value =
    timeFormat.indexOf('week') > -1
      ? formatWeek(new Date(), timeFormat)
      : formatFunction(new Date(), timeFormat)
}

onMounted(() => {
  timer = setInterval(displayTime, 1000)
})

onBeforeUnmount(() => {
  // 源代码 setInterval 从不清理，卸载时清除
  if (timer) clearInterval(timer)
  timer = null
})
</script>
<style lang="scss" scoped>
.text {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
