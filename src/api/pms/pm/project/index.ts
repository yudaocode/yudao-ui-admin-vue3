import request from '@/config/axios'

/** 项目分页 Request VO */
export interface PmsProjectPageReqVO extends PageParam {
  name?: string // 项目名称
  sceneType?: number // 列表场景，参见 PmsProjectSceneTypeEnum 枚举
  groupId?: number // 个人项目分组编号
  status?: number // 项目状态，参见 PmsProjectStatusEnum 枚举
  sortType?: number // 排序类型，参见 PmsProjectSortTypeEnum 枚举
}

/** 项目新增/修改 Request VO */
export interface PmsProjectSaveReqVO {
  id?: number // 项目编号
  name: string // 项目名称
  type: number // 项目类型，参见 PmsProjectTypeEnum 枚举
  level: number // 项目优先级，参见 PmsProjectLevelEnum 枚举
  description?: string // 项目描述
  openStatus: boolean // 是否公开
  icon: string // 项目图标
  startTime?: number | string // 开始时间
  endTime?: number | string // 截止时间
  memberUserIds?: number[] // 初始成员编号列表
}

/** 项目 Response VO */
export interface PmsProjectRespVO {
  id: number // 项目编号
  name: string // 项目名称
  status: number // 项目状态，参见 PmsProjectStatusEnum 枚举
  type: number // 项目类型，参见 PmsProjectTypeEnum 枚举
  level: number // 项目优先级，参见 PmsProjectLevelEnum 枚举
  description?: string // 项目描述
  openStatus: boolean // 是否公开
  icon: string // 项目图标
  startTime?: number | string // 开始时间
  endTime?: number | string // 截止时间
  archiveTime?: number // 归档时间
  recycleTime?: number // 移入回收站时间
  accessTime?: number // 最近访问时间
  createTime?: number // 创建时间
  creator?: string // 创建人编号
  creatorName?: string // 创建人姓名
  adminNames: string[] // 项目管理员姓名列表
  memberCount: number // 项目成员数量
  pendingWorkItemCount: number // 未开始工作项数量
  processingWorkItemCount: number // 进行中工作项数量
  completedWorkItemCount: number // 已完成工作项数量
  adminStatus: boolean // 当前用户是否为项目管理员
  ownerStatus: boolean // 当前用户是否拥有项目所有者权限
  memberStatus: boolean // 当前用户是否为项目成员
  exitStatus: boolean // 当前用户是否可以主动退出项目
  writeStatus: boolean // 当前用户是否可以编辑项目业务数据
  favoriteStatus: boolean // 当前用户是否已收藏
}

/** 项目概况趋势点 Response VO */
export interface PmsProjectOverviewTrendPointRespVO {
  date: string // 日期
  count: number // 当日完成数量
}

/** 项目概况分配给我的工作项 Response VO */
export interface PmsProjectOverviewAssignedWorkItemRespVO {
  id: number // 工作项编号
  serialNumber: number // 项目内序号
  type: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  name: string // 工作项标题
  status: number // 语义状态，参见 PmsWorkItemStatusTypeEnum 枚举
  endTime?: number // 截止时间
  progress: number // 完成进度
}

/** 项目概况 Response VO */
export interface PmsProjectOverviewRespVO {
  totalCount: number // 工作项总数
  pendingCount: number // 未开始工作项数量
  processingCount: number // 进行中工作项数量
  completedCount: number // 已完成工作项数量
  typeCountMap: Record<number, number> // 按工作项类型统计，键为工作项类型（参见 PmsWorkItemTypeEnum 枚举）
  completedTrends: PmsProjectOverviewTrendPointRespVO[] // 近十四日完成趋势
  assignedWorkItems: PmsProjectOverviewAssignedWorkItemRespVO[] // 分配给当前用户的未完成工作项
}

/** 查询项目分页 */
export const getProjectPage = async (params: PmsProjectPageReqVO) => {
  return await request.get<PageResult<PmsProjectRespVO[]>>({ url: '/pms/pm/project/page', params })
}

/** 查询星标项目列表 */
export const getFavoriteProjectList = async () => {
  return await request.get<PmsProjectRespVO[]>({ url: '/pms/pm/project/favorite-list' })
}

/** 查询项目详情 */
export const getProject = async (id: number) => {
  return await request.get<PmsProjectRespVO>({ url: '/pms/pm/project/get', params: { id } })
}

/** 新增项目 */
export const createProject = async (data: PmsProjectSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/project/create', data })
}

/** 更新项目 */
export const updateProject = async (data: PmsProjectSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/project/update', data })
}

/** 归档项目 */
export const archiveProject = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/project/archive', params: { id } })
}

/** 将项目移入回收站 */
export const recycleProject = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/project/recycle', params: { id } })
}

/** 恢复项目 */
export const restoreProject = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/project/restore', params: { id } })
}

/** 彻底删除回收站项目 */
export const deleteProject = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/pm/project/delete', params: { id } })
}

/** 查询项目概况 */
export const getProjectOverview = async (projectId: number) => {
  return await request.get<PmsProjectOverviewRespVO>({
    url: '/pms/pm/project/overview',
    params: { projectId }
  })
}
