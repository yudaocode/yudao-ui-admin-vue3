import request from '@/config/axios'

/** 工作台分页 Request VO */
export interface PmsWorkbenchPageReqVO extends PageParam {
  projectId?: number // 项目编号
  type?: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  name?: string // 名称
  status?: number // 状态，工作项为语义状态（参见 PmsWorkItemStatusTypeEnum 枚举），迭代为迭代状态（参见 PmsIterationStatusEnum 枚举）
  priority?: number // 优先级，参见 PmsWorkItemPriorityEnum 枚举
  iterationId?: number // 迭代编号
  endTime?: [string, string] // 截止时间范围
}

/** 工作台数量 Response VO */
export interface PmsWorkbenchCountRespVO {
  requirementCount: number // 需求数量
  taskCount: number // 任务数量
  defectCount: number // 缺陷数量
  iterationCount: number // 迭代数量
}

/** 工作台工作项 Response VO */
export interface PmsWorkbenchWorkItemRespVO {
  id: number // 工作项编号
  projectId: number // 项目编号
  projectName: string // 项目名称
  projectType: number // 项目类型，参见 PmsProjectTypeEnum 枚举
  type: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  serialNumber: number // 工作项序号
  name: string // 工作项名称
  priority?: number // 优先级，参见 PmsWorkItemPriorityEnum 枚举
  assigneeUserId?: number // 负责人用户编号
  assigneeUserName?: string // 负责人姓名
  creatorUserId?: number // 创建人用户编号
  creatorUserName?: string // 创建人姓名
  statusId: number // 状态编号
  statusName?: string // 状态名称
  status?: number // 语义状态，参见 PmsWorkItemStatusTypeEnum 枚举
  progress?: number // 进度
  startTime?: number // 开始时间
  endTime?: number // 结束时间
  writeStatus: boolean // 是否可编辑
  createTime: number // 创建时间
}

/** 工作台迭代 Response VO */
export interface PmsWorkbenchIterationRespVO {
  id: number // 迭代编号
  projectId: number // 项目编号
  projectName: string // 项目名称
  projectType: number // 项目类型，参见 PmsProjectTypeEnum 枚举
  name: string // 迭代名称
  status: number // 迭代状态，参见 PmsIterationStatusEnum 枚举
  startTime?: number // 开始时间
  endTime?: number // 结束时间
  target?: string // 迭代目标
}

/** 查询我的未完成事项数量 */
export const getWorkbenchCount = async (params: PmsWorkbenchPageReqVO) => {
  return await request.get<PmsWorkbenchCountRespVO>({ url: '/pms/pm/workbench/count', params })
}

/** 查询我负责的工作项分页 */
export const getWorkbenchWorkItemPage = async (params: PmsWorkbenchPageReqVO) => {
  return await request.get<PageResult<PmsWorkbenchWorkItemRespVO[]>>({
    url: '/pms/pm/workbench/work-item-page',
    params
  })
}

/** 查询我负责的迭代分页 */
export const getWorkbenchIterationPage = async (params: PmsWorkbenchPageReqVO) => {
  return await request.get<PageResult<PmsWorkbenchIterationRespVO[]>>({
    url: '/pms/pm/workbench/iteration-page',
    params
  })
}
