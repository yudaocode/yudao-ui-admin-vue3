import type { SurveyStyleConfig } from '@/api/survey/types'

import { SurveyBackgroundModeEnum, SurveyPaginationModeEnum } from '@/utils/constants'
import { isDarkColor, mix } from '@/utils/color'

/** 内置主题 */
export interface SurveyTheme {
  key: string // 主题标识
  name: string // 名称
  primaryColor: string // 主色
  progressColor: string // 进度条颜色
  backgroundColor: string // 背景色
}

/** 随主题套用的字段；LOGO、页脚、显示项与分页方式属于问卷自身 */
type SurveyThemeFields = Pick<
  SurveyStyleConfig,
  | 'backgroundColor'
  | 'backgroundImage'
  | 'backgroundMode'
  | 'headerHeight'
  | 'headerImage'
  | 'primaryColor'
  | 'progressColor'
>

export const SURVEY_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/

export const SURVEY_HEADER_HEIGHT_MIN = 80 // 页眉最小高度，像素

export const SURVEY_HEADER_HEIGHT_MAX = 400 // 页眉最大高度，像素

export const SURVEY_HEADER_HEIGHT_DEFAULT = 160 // 页眉默认高度，像素

export const SURVEY_THEMES: SurveyTheme[] = [
  {
    key: 'blue',
    name: '商务蓝',
    primaryColor: '#1677FF',
    progressColor: '#1677FF',
    backgroundColor: '#EFF5FF'
  },
  {
    key: 'green',
    name: '清新绿',
    primaryColor: '#16A34A',
    progressColor: '#22C55E',
    backgroundColor: '#EFFAF3'
  },
  {
    key: 'purple',
    name: '典雅紫',
    primaryColor: '#7C3AED',
    progressColor: '#8B5CF6',
    backgroundColor: '#F5F1FE'
  },
  {
    key: 'gray',
    name: '极简灰',
    primaryColor: '#475569',
    progressColor: '#64748B',
    backgroundColor: '#F3F4F6'
  },
  {
    key: 'orange',
    name: '活力橙',
    primaryColor: '#EA580C',
    progressColor: '#F97316',
    backgroundColor: '#FFF5ED'
  },
  {
    key: 'red',
    name: '中国红',
    primaryColor: '#DC2626',
    progressColor: '#EF4444',
    backgroundColor: '#FEF2F2'
  },
  {
    key: 'cyan',
    name: '湖水青',
    primaryColor: '#0891B2',
    progressColor: '#06B6D4',
    backgroundColor: '#ECFBFE'
  },
  {
    key: 'dark',
    name: '深邃黑',
    primaryColor: '#60A5FA',
    progressColor: '#60A5FA',
    backgroundColor: '#111827'
  }
]

/** 创建默认外观 */
export function createDefaultStyle(theme = 'blue'): SurveyStyleConfig {
  const { key, primaryColor, progressColor, backgroundColor } = getTheme(theme)
  return {
    theme: key,
    primaryColor,
    progressColor,
    backgroundColor,
    showNumber: true,
    showProgress: true,
    showTypeLabel: false,
    showDescription: true,
    paginationMode: SurveyPaginationModeEnum.PAGE
  }
}

/** 获取内置主题，未知标识取第一套 */
function getTheme(key?: string): SurveyTheme {
  return SURVEY_THEMES.find((theme) => theme.key === key) ?? SURVEY_THEMES[0]
}

/** 外观是否与主题一致：比较配色、图片与图片的展示方式，颜色不区分大小写 */
export function isSameTheme(style: SurveyStyleConfig, theme: SurveyThemeFields): boolean {
  return (
    (['primaryColor', 'progressColor', 'backgroundColor'] as const).every(
      (key) => style[key]?.toLowerCase() === theme[key]?.toLowerCase()
    ) &&
    (style.backgroundImage || '') === (theme.backgroundImage || '') &&
    (!style.backgroundImage || getBackgroundMode(style) === getBackgroundMode(theme)) &&
    (style.headerImage || '') === (theme.headerImage || '') &&
    (!style.headerImage || getHeaderHeight(style) === getHeaderHeight(theme))
  )
}

/** 获取背景图的铺放方式，未设置时为铺满 */
function getBackgroundMode(style: SurveyThemeFields): string {
  return style.backgroundMode || SurveyBackgroundModeEnum.COVER
}

/** 获取页眉高度，未设置时取默认值，并限制在允许的范围内 */
function getHeaderHeight(style: SurveyThemeFields): number {
  return Math.min(
    SURVEY_HEADER_HEIGHT_MAX,
    Math.max(SURVEY_HEADER_HEIGHT_MIN, Number(style.headerHeight) || SURVEY_HEADER_HEIGHT_DEFAULT)
  )
}

/** 取随主题套用的配色与图片；没有的图片显式置空，用于清除原有设置 */
export function pickThemeFields(theme: SurveyThemeFields): SurveyThemeFields {
  return {
    primaryColor: theme.primaryColor,
    progressColor: theme.progressColor,
    backgroundColor: theme.backgroundColor,
    backgroundImage: theme.backgroundImage || undefined,
    backgroundMode: theme.backgroundMode || undefined,
    headerImage: theme.headerImage || undefined,
    headerHeight: theme.headerHeight || undefined
  }
}

/** 套用内置主题，替换配色并清除背景图与页眉图，保留 LOGO 与显示开关 */
export function applyTheme(style: SurveyStyleConfig, key: string): SurveyStyleConfig {
  const theme = getTheme(key)
  return {
    ...style,
    theme: theme.key,
    ...pickThemeFields(theme)
  }
}

/** 取合法颜色，非法时用兜底值，避免任意文本进入 CSS */
function safeColor(color: string | undefined, fallback: string): string {
  return color && SURVEY_COLOR_PATTERN.test(color) ? color : fallback
}

/** 图片地址转 CSS url()，只接受 http(s) 与站内绝对路径；地址包在双引号内，拒绝可以跳出引号的字符，故不复用全局 isUrl */
function toCssUrl(url?: string): string {
  if (!url || !/^(https?:\/\/|\/(?!\/))[^\s"\\<>]+$/i.test(url)) {
    return 'none'
  }
  return `url("${url}")`
}

/**
 * 推导 CSS 变量，只写在 .survey-root 的行内样式上
 *
 * 混色在这里算好，不依赖浏览器的 color-mix
 */
export function getThemeCssVars(style: SurveyStyleConfig): Record<string, string> {
  const theme = getTheme(style.theme)
  const primary = safeColor(style.primaryColor, theme.primaryColor)
  const progress = safeColor(style.progressColor, primary)
  const background = safeColor(style.backgroundColor, theme.backgroundColor)
  const dark = isDarkColor(background)
  const surface = dark ? mix('#FFFFFF', background, 0.08) : '#ffffff'
  const vars: Record<string, string> = {
    '--survey-primary': primary,
    '--survey-on-primary': isDarkColor(primary) ? '#ffffff' : '#1f2937',
    '--survey-progress': progress,
    '--survey-bg': background,
    '--survey-bg-image': toCssUrl(style.backgroundImage),
    '--survey-bg-size': style.backgroundMode === SurveyBackgroundModeEnum.REPEAT ? 'auto' : 'cover',
    '--survey-bg-repeat':
      style.backgroundMode === SurveyBackgroundModeEnum.REPEAT ? 'repeat' : 'no-repeat',
    '--survey-bg-attachment':
      style.backgroundMode === SurveyBackgroundModeEnum.FIXED ? 'fixed' : 'scroll',
    '--survey-header-image': toCssUrl(style.headerImage),
    '--survey-header-height': `${getHeaderHeight(style)}px`,
    '--survey-surface': surface,
    '--survey-text': dark ? '#f3f4f6' : '#1f2937',
    '--survey-text-secondary': dark ? '#9ca3af' : '#6b7280',
    '--survey-border': dark ? mix('#FFFFFF', background, 0.2) : '#e5e7eb',
    '--el-color-primary': primary,
    '--el-color-primary-dark-2': mix(dark ? '#FFFFFF' : '#000000', primary, 0.2)
  }
  for (const level of [3, 5, 7, 8, 9]) {
    vars[`--el-color-primary-light-${level}`] = mix(surface, primary, level / 10)
  }
  if (dark) {
    Object.assign(vars, {
      '--el-bg-color': surface,
      '--el-bg-color-overlay': surface,
      '--el-fill-color-blank': surface,
      '--el-fill-color-light': mix('#FFFFFF', background, 0.12),
      '--el-text-color-primary': '#f3f4f6',
      '--el-text-color-regular': '#e5e7eb',
      '--el-text-color-secondary': '#9ca3af',
      '--el-text-color-placeholder': '#6b7280',
      '--el-border-color': mix('#FFFFFF', background, 0.25),
      '--el-border-color-light': mix('#FFFFFF', background, 0.2),
      '--el-border-color-lighter': mix('#FFFFFF', background, 0.16)
    })
  }
  return vars
}
