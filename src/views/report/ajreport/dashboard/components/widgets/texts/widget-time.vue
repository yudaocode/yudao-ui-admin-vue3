<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widget-data'

defineOptions({ name: 'WidgetTime' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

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

/** 按格式格式化时间 */
function formatFunction(date: Date, fmt: string) {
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

/** 补零到两位 */
function check(val: number) {
  return val < 10 ? '0' + val : val
}

/** 按带星期的格式格式化时间 */
function formatWeek(date: Date, fmt: string) {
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

/** 刷新显示的时间 */
function displayTime() {
  const timeFormat = transStyle.value.timeFormat
  timestr.value =
    timeFormat.indexOf('week') > -1
      ? formatWeek(new Date(), timeFormat)
      : formatFunction(new Date(), timeFormat)
}

/** 初始化 */
onMounted(() => {
  timer = setInterval(displayTime, 1000)
})

/** 卸载 */
onBeforeUnmount(() => {
  // 卸载时清除定时器
  if (timer) {
    clearInterval(timer)
  }
  timer = null
})
</script>

<template>
  <div class="wh-full overflow-hidden" :style="styleColor">{{ timestr }}</div>
</template>
