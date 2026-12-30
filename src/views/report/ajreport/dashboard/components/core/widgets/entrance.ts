/**
 * 通用入场动效：每个组件的「入场动画」配置（setup.entranceType、entranceDuration、entranceDelay、entranceLoop），
 * 由查看器（后台预览、匿名分享共用）和设计器套在组件根元素上（class + style 透传），动画本身是 CSS 关键帧（见 styles/entrance.scss）。
 *
 * 何时播放：
 * - 查看器：打开大屏（含切换大屏）后第一次渲染时播放一次；定时刷新重建组件时不再播放，避免每次刷新整屏闪一遍。
 *   开启「循环播放」的组件一直往复播放，刷新后照常
 * - 设计器：改入场动画配置时播放一次作为预览（循环也只播一遍），打开、拖动、缩放时不播放
 * 系统开启「减少动态效果」（prefers-reduced-motion: reduce）时不播放，组件直接显示。
 * 旧大屏、新组件缺省为无动画，显示与原来相同
 */
import type { WidgetOptionGroup } from '@/views/report/ajreport/dashboard/designer/tools/types'
import '../../styles/entrance.scss'

export const AJ_ENTRANCE_OPTIONS = [
  { code: 'none', name: '无' },
  { code: 'fade', name: '淡入' },
  { code: 'zoom', name: '放大进入' },
  { code: 'bounce', name: '弹跳放大' },
  { code: 'slide-up', name: '自下而上' },
  { code: 'slide-down', name: '自上而下' },
  { code: 'slide-left', name: '自右向左' },
  { code: 'slide-right', name: '自左向右' }
] // 动画类型：code 与关键帧 aj-entrance-<code> 对应

const ENTRANCE_CODES = new Set(
  AJ_ENTRANCE_OPTIONS.map((item) => item.code).filter((code) => code !== 'none')
)

export const AJ_ENTRANCE_DURATION = 800 // 默认时长（毫秒）
const MIN_DURATION = 100 // 最短时长（毫秒）
const MAX_DURATION = 10000 // 最长时长（毫秒）
const MAX_DELAY = 60000 // 最长延迟（毫秒）

/** 配置面板的「入场动画」分组；每个组件定义在 widgetDefinitions 里统一追加 */
export const entranceGroup = (): WidgetOptionGroup => ({
  name: '入场动画',
  list: [
    {
      type: 'el-select',
      label: '动画效果',
      name: 'entranceType',
      required: false,
      selectOptions: AJ_ENTRANCE_OPTIONS,
      value: 'none'
    },
    {
      type: 'el-input-number',
      label: '时长(毫秒)',
      name: 'entranceDuration',
      required: false,
      value: AJ_ENTRANCE_DURATION,
      options: { min: MIN_DURATION, max: MAX_DURATION }
    },
    {
      type: 'el-input-number',
      label: '延迟(毫秒)',
      name: 'entranceDelay',
      required: false,
      value: 0,
      options: { min: 0, max: MAX_DELAY }
    },
    // 循环：入场效果往复播放（进入、退回、再进入），适合需要持续吸引注意的组件
    { type: 'el-switch', label: '循环播放', name: 'entranceLoop', required: false, value: false }
  ]
})

/** 转成数字并限制在 min～max 之间，空值或非数字时取 fallback */
const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const num = Number(value)
  if (value === '' || value === null || value === undefined || !Number.isFinite(num)) {
    return fallback
  }
  return Math.min(Math.max(num, min), max)
}

/** 保存的入场配置（不合法的类型按无动画） */
export interface AjEntranceConfig {
  type: string
  duration: number
  delay: number
  loop: boolean
}

/** 读取组件的入场动画配置，类型不合法时为 null */
export const getEntranceConfig = (setup?: Record<string, any> | null): AjEntranceConfig | null => {
  const type = setup?.entranceType
  if (typeof type !== 'string' || !ENTRANCE_CODES.has(type)) {
    return null
  }
  return {
    type,
    duration: clamp(setup!.entranceDuration, MIN_DURATION, MAX_DURATION, AJ_ENTRANCE_DURATION),
    delay: clamp(setup!.entranceDelay, 0, MAX_DELAY, 0),
    loop: setup!.entranceLoop === true
  }
}

/**
 * 套在组件根元素上的 class 和 style；不播放时返回空对象（不加任何属性，组件与原来相同）。
 * once：只播一遍（设计器预览），循环配置也忽略
 */
export const getEntranceBinding = (
  config: AjEntranceConfig | null,
  play: boolean,
  once = false
): { class?: string[]; style?: Record<string, string> } => {
  if (!config || !play) {
    return {}
  }
  const loop = config.loop && !once
  return {
    class: ['aj-entrance', `aj-entrance-${config.type}`],
    style: {
      animationDuration: `${config.duration}ms`,
      animationDelay: `${config.delay}ms`,
      animationIterationCount: loop ? 'infinite' : '1',
      animationDirection: loop ? 'alternate' : 'normal'
    }
  }
}
