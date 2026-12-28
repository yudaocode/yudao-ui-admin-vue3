import { PmsProjectType, PmsWorkItemType } from '@/utils/constants'

/** PMS 工作台页签 */
export const PmsWorkbenchTab = {
  ALL: 'all', // 全部事项
  REQUIREMENT: 'requirement', // 需求
  TASK: 'task', // 任务
  DEFECT: 'defect', // 缺陷
  ITERATION: 'iteration' // 迭代
} as const

export const PmsWorkbenchTabOptions = [
  { label: '全部事项', value: PmsWorkbenchTab.ALL, countKey: 'allCount' },
  { label: '需求', value: PmsWorkbenchTab.REQUIREMENT, countKey: 'requirementCount' },
  { label: '任务', value: PmsWorkbenchTab.TASK, countKey: 'taskCount' },
  { label: '缺陷', value: PmsWorkbenchTab.DEFECT, countKey: 'defectCount' },
  { label: '迭代', value: PmsWorkbenchTab.ITERATION, countKey: 'iterationCount' }
] as const // PMS 工作台页签选项

export const PmsIterationOverviewCardOptions = [
  { label: '总事项', field: 'totalCount' },
  { label: '未开始', field: 'pendingCount' },
  { label: '进行中', field: 'processingCount' },
  { label: '已完成', field: 'completedCount' }
] as const // PMS 迭代概览统计卡片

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
] as const // PMS 工作项协作配置选项
