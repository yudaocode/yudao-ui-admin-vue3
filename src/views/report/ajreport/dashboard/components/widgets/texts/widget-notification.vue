<!--
 * 通知：预览、分享时弹出宿主的通知（ElNotification），设计器里只显示配置预览、不弹出。
 * 参考上游 AJ-Report PR !31（通知，开发中），数据为 [{ title, message, type }]：静态数据，或数据集按字段用途映射。
 * 标题、内容一律按纯文本显示；定时刷新时只弹出新出现的通知，与上一轮相同的不再弹出
 !-->
<script lang="ts" setup>
import type { NotificationHandle, NotificationType } from 'element-plus'

import { ElNotification } from 'element-plus'

import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetNotification' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, stopRefresh, loadDynamicData } = useWidget(props)

/** 一条通知 */
interface NotificationItem {
  title: string
  message: string
  type: NotificationType
}

const NOTIFICATION_TYPES: NotificationType[] = ['success', 'warning', 'info', 'error']
const NOTIFICATION_POSITIONS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'] as const
const MIN_REFRESH_TIME = 1000 // 动态数据的最短刷新间隔（毫秒），避免误配成 0 时频繁取数

const items = ref<NotificationItem[]>([]) // 当前数据的通知
let shownKeys = new Set<string>() // 已弹出、且仍在当前数据里的通知
const handles = new Set<NotificationHandle>() // 未关闭的通知，卸载时关闭
let unmounted = false // 已卸载：卸载前发出、之后才返回的取数结果不再弹出通知

/** 转成文本：null、undefined 为空串 */
function toText(value: unknown) {
  return value === undefined || value === null ? '' : String(value)
}

/** 一行数据转成通知：类型不合法时取配置的默认类型 */
function toItem(row: Record<string, any>): NotificationItem {
  const type = toText(row?.type) as NotificationType
  const defaultType = optionsSetup.value.notifyType as NotificationType
  return {
    title: toText(row?.title),
    message: toText(row?.message),
    type: NOTIFICATION_TYPES.includes(type)
      ? type
      : NOTIFICATION_TYPES.includes(defaultType)
        ? defaultType
        : 'info'
  }
}

/** 静态数据：[{ title, message, type }]，可以是 JSON 文本；单个对象按一条处理，格式不对时没有通知 */
function parseStaticData(value: unknown): Record<string, any>[] {
  let data = value
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return []
    }
  }
  if (Array.isArray(data)) {
    return data
  }
  return data && typeof data === 'object' ? [data as Record<string, any>] : []
}

/** 动态数据：数据集的行原样返回（见 chart-data.ts），按字段用途（字段名 -> title、message、type）映射 */
function mapDynamicRows(rows: unknown): Record<string, any>[] {
  const properties: Record<string, string> = optionsData.value.dynamicData?.chartProperties || {}
  return (Array.isArray(rows) ? rows : []).map((row) => {
    const obj: Record<string, any> = {}
    for (const field in properties) {
      obj[properties[field]] = row?.[field]
    }
    return obj
  })
}

/**
 * 通知挂载的位置：有容器元素全屏（HTML Fullscreen API）时挂到全屏元素里，否则同默认挂到 body。
 * 全屏时只显示全屏元素内的内容；整页全屏（html）时 body 仍可见，视频等元素全屏时内部不能显示，都按默认
 */
function getAppendTo(): HTMLElement | undefined {
  const el = document.fullscreenElement
  if (!(el instanceof HTMLElement) || el === document.documentElement) {
    return undefined
  }
  return el instanceof HTMLMediaElement || el instanceof HTMLIFrameElement ? undefined : el
}

/** 停留时间（毫秒）：清空（null、空串）或不合法时为默认 4500，显式 0 表示不自动关闭 */
function getDuration(value: unknown) {
  const duration = value === null || value === undefined || value === '' ? NaN : Number(value)
  return duration >= 0 ? duration : 4500
}

/** 弹出一条通知：标题、内容按纯文本显示 */
function notify(item: NotificationItem) {
  const setup = optionsSetup.value
  const handle = ElNotification({
    title: item.title,
    message: item.message,
    type: item.type,
    duration: getDuration(setup.duration),
    position: NOTIFICATION_POSITIONS.includes(setup.position) ? setup.position : 'top-right',
    appendTo: getAppendTo(),
    onClose: () => handles.delete(handle)
  })
  handles.add(handle)
}

/**
 * 弹出新出现的通知：上一轮已弹出、这一轮仍在的不再弹出；同一轮里相同的只弹一条。
 * 每轮最多弹出 maxCount 条，超出的留到下一轮
 */
function notifyNewItems() {
  const maxCount = Number(optionsSetup.value.maxCount) > 0 ? Number(optionsSetup.value.maxCount) : 5
  const nextKeys = new Set<string>()
  let count = 0
  for (const item of items.value) {
    const key = JSON.stringify([item.title, item.message, item.type])
    if (shownKeys.has(key) || nextKeys.has(key)) {
      nextKeys.add(key)
      continue
    }
    if (count >= maxCount) {
      continue
    }
    count++
    nextKeys.add(key)
    notify(item)
  }
  shownKeys = nextKeys
}

/** 设置通知数据：预览、分享时弹出新出现的通知；设计器只更新配置预览 */
function setItems(rows: Record<string, any>[]) {
  if (unmounted) {
    return
  }
  items.value = rows.map(toItem).filter((item) => item.title || item.message)
  if (props.ispreview) {
    notifyNewItems()
  }
}

/** 数据解析：静态数据直接使用；动态数据立即取一次，预览时按刷新时间定时取数 */
function setOptionsData() {
  stopRefresh()
  const data = optionsData.value
  if (data.dataType === 'dynamicData') {
    // 切到动态、还没选数据集时，清掉静态数据的预览
    if (!data.dynamicData?.setCode) {
      setItems([])
      return
    }
    const refreshTime = Math.max(Number(data.refreshTime) || 0, MIN_REFRESH_TIME)
    loadDynamicData(data.dynamicData, refreshTime, (res) => setItems(mapDynamicRows(res)))
  } else {
    setItems(parseStaticData(data.staticData))
  }
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

/** 初始化 */
onMounted(setOptionsData)

/** 卸载 */
onBeforeUnmount(() => {
  // 离开预览、分享页面时，关闭仍在显示的通知（定时取数由 useWidget 清理）；之后返回的取数结果不再弹出
  unmounted = true
  handles.forEach((handle) => handle.close())
  handles.clear()
})
</script>

<template>
  <div v-if="!ispreview" class="wh-full overflow-hidden notification-preview">
    <div v-if="items.length === 0" class="notification-empty">通知：暂无数据</div>
    <div
      v-for="(item, index) in items"
      :key="index"
      class="notification-item"
      :class="'is-' + item.type"
    >
      <div class="notification-title">{{ item.title }}</div>
      <div class="notification-message">{{ item.message }}</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.notification-preview {
  padding: 6px;
  font-size: 12px;
  color: #fff;
  background: rgb(0 0 0 / 25%);
  border: 1px dashed rgb(255 255 255 / 40%);
  box-sizing: border-box;
}

.notification-empty {
  color: rgb(255 255 255 / 60%);
}

.notification-item {
  padding: 4px 6px;
  margin-bottom: 4px;
  border-left: 3px solid #909399;

  &.is-success {
    border-left-color: #67c23a;
  }

  &.is-warning {
    border-left-color: #e6a23c;
  }

  &.is-error {
    border-left-color: #f56c6c;
  }
}

.notification-title {
  font-weight: bold;
}

.notification-message {
  word-break: break-all;
  white-space: pre-line;
}
</style>
