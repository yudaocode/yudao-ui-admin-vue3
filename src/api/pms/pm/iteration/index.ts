import request from '@/config/axios'

/** 项目迭代分页 Request VO */
export interface PmsIterationPageReqVO extends PageParam {
  projectId: number // 项目编号
  name?: string // 迭代名称
  status?: number // 迭代状态，参见 PmsIterationStatusEnum 枚举
}

/** 项目迭代新增/修改 Request VO */
export interface PmsIterationSaveReqVO {
  id?: number // 迭代编号
  projectId: number // 项目编号
  name: string // 迭代名称
  ownerUserId?: number // 负责人用户编号
  startTime?: number | string // 开始时间
  endTime?: number | string // 结束时间
  target?: string // 迭代目标
  description?: string // 迭代描述
}

/** 项目迭代开始 Request VO */
export interface PmsIterationStartReqVO {
  id: number // 迭代编号
  startTime: number // 开始时间
  endTime: number // 结束时间
}

/** 项目迭代 Response VO */
export interface PmsIterationRespVO {
  id: number // 迭代编号
  projectId: number // 项目编号
  name: string // 迭代名称
  ownerUserId?: number // 负责人用户编号
  status: number // 迭代状态，参见 PmsIterationStatusEnum 枚举
  ownerUserName?: string // 负责人姓名
  startTime?: number | string // 开始时间
  endTime?: number | string // 结束时间
  target?: string // 迭代目标
  description?: string // 迭代描述
  finishTime?: number // 完成时间
  sort: number // 显示顺序
  progress: number // 完成进度百分比
  createTime: number // 创建时间
}

/** 迭代概览状态趋势项 Response VO */
export interface PmsIterationOverviewTrendItemRespVO {
  date: string // 日期
  pendingCount: number // 当日未开始工作项数量
  processingCount: number // 当日进行中工作项数量
  completedCount: number // 当日已完成工作项数量
}

/** 迭代概览燃尽图项 Response VO */
export interface PmsIterationOverviewBurnDownItemRespVO {
  date: string // 日期
  idealRemaining: number // 理想剩余工时，单位：小时
  actualRemaining: number // 实际剩余工时，单位：小时
}

/** 迭代概览动态项 Response VO */
export interface PmsIterationOverviewActivityItemRespVO {
  id: number // 动态编号
  workItemId: number // 工作项编号
  workItemSerialNumber: number // 工作项序号
  workItemName: string // 工作项名称
  operatorUserId: number // 操作人编号
  operatorUserName?: string // 操作人昵称
  content: string // 动态内容
  createTime: number // 创建时间
}

/** 迭代概览 Response VO */
export interface PmsIterationOverviewRespVO {
  totalCount: number // 工作项总数
  pendingCount: number // 未开始工作项数量
  processingCount: number // 进行中工作项数量
  completedCount: number // 已完成工作项数量
  progress: number // 完成进度百分比
  typeCountMap: Record<number, number> // 工作项类型数量统计，键为工作项类型（参见 PmsWorkItemTypeEnum 枚举）
  typeStatusCountMap: Record<number, Record<number, number>> // 工作项类型和语义状态数量统计，外层键为工作项类型（参见 PmsWorkItemTypeEnum 枚举），内层键为语义状态（参见 PmsWorkItemStatusTypeEnum 枚举）
  statusTrends: PmsIterationOverviewTrendItemRespVO[] // 状态趋势
  burnDowns: PmsIterationOverviewBurnDownItemRespVO[] // 燃尽图数据
  recentActivities: PmsIterationOverviewActivityItemRespVO[] // 最近动态列表
}

/** 查询项目迭代分页 */
export const getIterationPage = async (params: PmsIterationPageReqVO) => {
  return await request.get<PageResult<PmsIterationRespVO[]>>({
    url: '/pms/pm/iteration/page',
    params
  })
}

/** 查询项目迭代 */
export const getIteration = async (id: number) => {
  return await request.get<PmsIterationRespVO>({ url: '/pms/pm/iteration/get', params: { id } })
}

/** 查询项目迭代概览 */
export const getIterationOverview = async (id: number) => {
  return await request.get<PmsIterationOverviewRespVO>({
    url: '/pms/pm/iteration/overview',
    params: { id }
  })
}

/** 新增项目迭代 */
export const createIteration = async (data: PmsIterationSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/iteration/create', data })
}

/** 更新项目迭代 */
export const updateIteration = async (data: PmsIterationSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/iteration/update', data })
}

/** 开始项目迭代 */
export const startIteration = async (data: PmsIterationStartReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/iteration/start', data })
}

/** 完成项目迭代 */
export const completeIteration = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/iteration/complete', params: { id } })
}

/** 删除项目迭代 */
export const deleteIteration = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/pm/iteration/delete', params: { id } })
}
