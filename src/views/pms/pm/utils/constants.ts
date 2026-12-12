import { PmsProjectType, PmsWorkItemType } from '@/utils/constants'

/** PMS 项目优先级 */
export const PmsProjectLevel = {
  NORMAL: 3
} as const

/** PMS 项目成员权限级别 */
export const PmsProjectMemberLevel = {
  OWNER: 1,
  ADMIN: 2,
  WRITE: 3,
  READ: 4
} as const

/** PMS 工作台页签 */
export const PmsWorkbenchTab = {
  ALL: 'all',
  REQUIREMENT: 'requirement',
  TASK: 'task',
  DEFECT: 'defect',
  ITERATION: 'iteration'
} as const

/** PMS 工作台页签选项 */
export const PmsWorkbenchTabOptions = [
  { label: '全部事项', value: PmsWorkbenchTab.ALL, countKey: 'allCount' },
  { label: '需求', value: PmsWorkbenchTab.REQUIREMENT, countKey: 'requirementCount' },
  { label: '任务', value: PmsWorkbenchTab.TASK, countKey: 'taskCount' },
  { label: '缺陷', value: PmsWorkbenchTab.DEFECT, countKey: 'defectCount' },
  { label: '迭代', value: PmsWorkbenchTab.ITERATION, countKey: 'iterationCount' }
] as const

/** PMS 迭代概览统计卡片 */
export const PmsIterationOverviewCardOptions = [{ label: '总事项', field: 'totalCount' }] as const

/** PMS 工作项协作配置选项 */
export const PmsWorkItemConfigurationOptions = [
  {
    type: PmsWorkItemType.REQUIREMENT,
    projectTypes: [PmsProjectType.AGILE],
    description: '配置需求的状态流转和看板分组。'
  },
  {
    type: PmsWorkItemType.TASK,
    projectTypes: [PmsProjectType.GENERAL, PmsProjectType.AGILE],
    description: '配置任务的状态流转和看板分组。'
  },
  {
    type: PmsWorkItemType.DEFECT,
    projectTypes: [PmsProjectType.AGILE],
    description: '配置缺陷的状态流转和看板分组。'
  }
] as const
