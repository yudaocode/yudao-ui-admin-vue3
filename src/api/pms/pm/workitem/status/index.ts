import request from '@/config/axios'

/** 工作项状态创建 Request VO */
export interface PmsWorkItemStatusCreateReqVO {
  projectId: number // 项目编号
  workItemType: number // 工作项类型
  name: string // 状态名称
  statusType: number // 语义状态
  description?: string // 状态描述
}

/** 工作项状态配置更新 Request VO */
export interface PmsWorkItemStatusConfigUpdateReqVO {
  id: number // 状态编号
  name: string // 状态名称
  statusType: number // 语义状态
  description?: string // 状态描述
}

/** 工作项状态排序 Request VO */
export interface PmsWorkItemStatusSortReqVO {
  statusIds: number[] // 状态编号列表，顺序即显示顺序
}

/** 工作项状态删除 Request VO */
export interface PmsWorkItemStatusDeleteReqVO {
  id: number // 待删除状态编号
  transferStatusId?: number // 工作项迁入状态编号；待删除状态存在工作项时必填
}

/** 工作项看板配置保存看板列 Request VO */
export interface PmsWorkItemBoardConfigSaveBoardReqVO {
  id?: number // 看板列编号
  name: string // 看板列名称
  statusIds?: number[] // 关联状态编号列表，可为空
}

/** 工作项看板配置保存 Request VO */
export interface PmsWorkItemBoardConfigSaveReqVO {
  projectId: number // 项目编号
  workItemType: number // 工作项类型
  boards: PmsWorkItemBoardConfigSaveBoardReqVO[] // 看板列列表
}

/** 工作项看板状态 Response VO */
export interface PmsWorkItemStatusRespVO {
  id: number // 状态编号
  projectId: number // 项目编号
  workItemType: number // 工作项类型
  name: string // 状态名称
  statusType: number // 语义状态
  description?: string // 状态描述
  boardName: string // 所属看板列名称
  defaultStatus: boolean // 是否初始状态
  sort: number // 显示顺序
}

/** 工作项看板配置看板列 Response VO */
export interface PmsWorkItemBoardConfigBoardRespVO {
  id: number // 看板列编号
  name: string // 看板列名称
  statusIds: number[] // 关联状态编号列表
}

/** 工作项看板配置 Response VO */
export interface PmsWorkItemBoardConfigRespVO {
  boards: PmsWorkItemBoardConfigBoardRespVO[] // 看板列列表
  unassignedStatusIds: number[] // 未放入看板的状态编号列表
}

/** 查询工作项状态详情 */
export const getWorkItemStatus = async (id: number) => {
  return await request.get<PmsWorkItemStatusRespVO>({
    url: '/pms/pm/work-item-status/get',
    params: { id }
  })
}

/** 查询工作项状态列表 */
export const getWorkItemStatusList = async (projectId: number, type: number) => {
  return await request.get<PmsWorkItemStatusRespVO[]>({
    url: '/pms/pm/work-item-status/list',
    params: { projectId, type }
  })
}

/** 新增工作项状态 */
export const createWorkItemStatus = async (data: PmsWorkItemStatusCreateReqVO) => {
  return await request.post<number>({ url: '/pms/pm/work-item-status/create', data })
}

/** 修改工作项状态配置 */
export const updateWorkItemStatusConfig = async (data: PmsWorkItemStatusConfigUpdateReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item-status/update', data })
}

/** 修改默认工作项状态 */
export const updateDefaultWorkItemStatus = async (id: number) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item-status/update-default',
    params: { id }
  })
}

/** 修改工作项状态顺序 */
export const updateWorkItemStatusSort = async (statusIds: number[]) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item-status/update-sort',
    data: { statusIds }
  })
}

/** 查询工作项看板配置 */
export const getWorkItemBoardConfig = async (projectId: number, type: number) => {
  return await request.get<PmsWorkItemBoardConfigRespVO>({
    url: '/pms/pm/work-item-status/get-board-config',
    params: { projectId, type }
  })
}

/** 修改工作项看板配置 */
export const updateWorkItemBoardConfig = async (
  projectId: number,
  workItemType: number,
  boards: PmsWorkItemBoardConfigSaveBoardReqVO[]
) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item-status/update-board-config',
    data: { projectId, workItemType, boards }
  })
}

/** 删除工作项状态 */
export const deleteWorkItemStatus = async (id: number, transferStatusId?: number) => {
  return await request.delete<boolean>({
    url: '/pms/pm/work-item-status/delete',
    data: { id, transferStatusId }
  })
}
