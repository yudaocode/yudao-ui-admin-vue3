import type { SurveyCheckItem } from '../../schema'

import { SurveyCheckTargetEnum } from '@/utils/constants'

const TARGET_TABS: Record<string, string> = {
  [SurveyCheckTargetEnum.BOOKING]: '设置',
  [SurveyCheckTargetEnum.EVALUATION]: '设置',
  [SurveyCheckTargetEnum.QUERY]: '设置',
  [SurveyCheckTargetEnum.SETTING]: '设置',
  [SurveyCheckTargetEnum.RESPONDENT]: '投放'
} // 不在设计器内修改的检查项，对应的详情页签

/** 获取检查项的修改位置提示；在设计器内修改的返回空文本 */
export function getCheckItemTip(item: SurveyCheckItem): string {
  const tab = TARGET_TABS[item.target]
  return tab ? `（在「${tab}」中修改）` : ''
}
