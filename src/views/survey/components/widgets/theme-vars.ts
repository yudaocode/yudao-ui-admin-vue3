import type { SurveyStyleConfig } from '@/api/survey/schema'

import { isDarkColor } from '@/utils/color'

import { getThemeCssVars } from '../schema'

/** 组件库的浅色变量；问卷配色由外观决定，不能随后台或系统的暗色模式变化 */
const LIGHT_VARS: Record<string, string> = {
  '--el-bg-color': '#ffffff',
  '--el-bg-color-overlay': '#ffffff',
  '--el-fill-color': '#f0f2f5',
  '--el-fill-color-blank': '#ffffff',
  '--el-fill-color-light': '#f5f7fa',
  '--el-fill-color-lighter': '#fafafa',
  '--el-text-color-primary': '#303133',
  '--el-text-color-regular': '#606266',
  '--el-text-color-secondary': '#909399',
  '--el-text-color-placeholder': '#a8abb2',
  '--el-text-color-disabled': '#c0c4cc',
  '--el-disabled-bg-color': '#f5f7fa',
  '--el-disabled-text-color': '#a8abb2',
  '--el-disabled-border-color': '#e4e7ed',
  '--el-border-color': '#dcdfe6',
  '--el-border-color-light': '#e4e7ed',
  '--el-border-color-lighter': '#ebeef5',
  '--el-border-color-hover': '#c0c4cc',
  '--el-mask-color': 'rgba(255, 255, 255, 0.9)'
}

const DARK_VARS: Record<string, string> = {
  '--el-fill-color': 'rgba(255, 255, 255, 0.12)',
  '--el-fill-color-lighter': 'rgba(255, 255, 255, 0.06)',
  '--el-text-color-disabled': '#6b7280',
  '--el-disabled-bg-color': 'rgba(255, 255, 255, 0.06)',
  '--el-disabled-text-color': '#9ca3af',
  '--el-disabled-border-color': 'rgba(255, 255, 255, 0.16)',
  '--el-border-color-hover': 'rgba(255, 255, 255, 0.4)',
  '--el-mask-color': 'rgba(0, 0, 0, 0.8)'
}

/** 获取问卷根元素的样式：外观变量、组件库变量与原生控件的明暗 */
export function getSurveyRootStyle(style: SurveyStyleConfig): Record<string, string> {
  const vars = getThemeCssVars(style)
  const dark = isDarkColor(vars['--survey-bg'])
  return {
    ...LIGHT_VARS,
    ...(dark ? DARK_VARS : {}),
    ...vars,
    'color-scheme': dark ? 'dark' : 'light'
  }
}
