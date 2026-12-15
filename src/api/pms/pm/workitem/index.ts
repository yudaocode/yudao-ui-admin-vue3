import type { AxiosRequestConfig } from 'axios'

import request from '@/config/axios'
import type { PmsWorkItemLabelRespVO } from './label'
import type { PmsWorkItemStatusRespVO } from './status'

/** 工作项分页 Request VO */
export interface PmsWorkItemPageReqVO extends PageParam {
  projectId: number // 项目编号
  type?: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  types?: number[] // 工作项类型列表，参见 PmsWorkItemTypeEnum 枚举
  name?: string // 工作项标题
  status?: number // 语义状态，参见 PmsWorkItemStatusTypeEnum 枚举
  statuses?: number[] // 语义状态列表，参见 PmsWorkItemStatusTypeEnum 枚举
  priority?: number // 优先级，参见 PmsWorkItemPriorityEnum 枚举
  priorities?: number[] // 优先级列表，参见 PmsWorkItemPriorityEnum 枚举
  lifecycleStatus?: number // 生命周期状态，参见 PmsWorkItemLifecycleStatusEnum 枚举
  statusId?: number // 看板状态编号
  iterationId?: number // 迭代编号
  iterationIds?: number[] // 迭代编号列表
  excludedIterationIds?: number[] // 排除的迭代编号列表
  parentId?: number // 父工作项编号
  labelIds?: number[] // 标签编号列表
  unplannedOnly?: boolean // 是否只查询未规划工作项
  planningOnly?: boolean // 是否用于待规划视图；为 true 时只查询一级工作项并按规划顺序返回
  rootOnly?: boolean // 是否只查询一级工作项
  assigneeUserId?: number // 负责人用户编号
  assigneeUserIds?: number[] // 负责人用户编号列表
}

/** 工作项看板 Request VO */
export type PmsWorkItemBoardReqVO = PmsWorkItemPageReqVO

/** 工作项新增/修改 Request VO */
export interface PmsWorkItemSaveReqVO {
  id?: number // 工作项编号
  projectId: number // 项目编号
  type: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  name: string // 工作项标题
  description?: string // 工作项描述
  priority: number // 优先级，参见 PmsWorkItemPriorityEnum 枚举
  assigneeUserId?: number // 负责人用户编号
  memberUserIds?: number[] // 参与人用户编号列表
  iterationId?: number // 所属迭代编号
  parentId?: number // 父工作项编号
  relatedRequirementId?: number // 关联需求编号
  defectType?: number // 缺陷类型，参见 PmsWorkItemDefectTypeEnum 枚举
  startTime?: Date // 开始时间
  endTime?: Date // 截止时间
  estimatedHours?: number // 预估工时，单位：小时
  progress: number // 完成进度
  fileUrls?: string[] // 附件地址列表
  labelIds?: number[] // 标签编号列表
  childWorkItemNames?: string[] // 创建时同时新增的子工作项标题列表
  actualHours?: number // 创建时登记的实际投入工时，单位：小时
  remainingHours?: number // 创建时登记的剩余工时，单位：小时
}

/** 工作项名称更新 Request VO */
export interface PmsWorkItemNameUpdateReqVO {
  id: number // 工作项编号
  name: string // 工作项标题
}

/** 工作项状态更新 Request VO */
export interface PmsWorkItemStatusUpdateReqVO {
  id: number // 工作项编号
  statusId: number // 目标看板状态编号
}

/** 工作项所属迭代更新 Request VO */
export interface PmsWorkItemIterationUpdateReqVO {
  id: number // 工作项编号
  iterationId?: number // 迭代编号；为空表示移回待规划
}

/** 工作项看板排序 Request VO */
export interface PmsWorkItemSortReqVO {
  statusId: number // 看板状态编号
  workItemIds: number[] // 工作项编号列表，顺序即看板显示顺序
}

/** 待规划和迭代工作项排序 Request VO */
export interface PmsWorkItemPlanningSortReqVO {
  projectId: number // 项目编号
  iterationId?: number // 迭代编号；为空时表示 Backlog
  workItemIds: number[] // 工作项编号列表，顺序即显示顺序
}

/** 工作项 Response VO */
export interface PmsWorkItemRespVO {
  id: number // 工作项编号
  projectId: number // 项目编号
  type: number // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  serialNumber: number // 项目内工作项序号
  name: string // 工作项标题
  description?: string // 工作项描述
  priority: number // 优先级，参见 PmsWorkItemPriorityEnum 枚举
  assigneeUserId?: number // 负责人用户编号
  assigneeUserName?: string // 负责人姓名
  memberUserIds?: number[] // 参与人用户编号列表
  memberUserNames?: string[] // 参与人姓名列表
  statusId: number // 看板状态编号
  statusName: string // 看板状态名称
  status: number // 语义状态，参见 PmsWorkItemStatusTypeEnum 枚举
  lifecycleStatus: number // 生命周期状态，参见 PmsWorkItemLifecycleStatusEnum 枚举
  archiveTime?: Date // 归档时间
  recycleTime?: Date // 移入回收站时间
  iterationId?: number // 所属迭代编号
  iterationName: string // 所属迭代名称
  parentId?: number // 父工作项编号
  relatedRequirementId?: number // 关联需求编号
  relatedRequirementName?: string // 关联需求标题
  defectType?: number // 缺陷类型，参见 PmsWorkItemDefectTypeEnum 枚举
  startTime?: Date // 开始时间
  endTime?: Date // 截止时间
  estimatedHours?: number // 预估工时
  progress: number // 完成进度
  fileUrls?: string[] // 附件地址列表
  labelIds?: number[] // 标签编号列表
  labels?: PmsWorkItemLabelRespVO[] // 标签列表
  sort: number // 看板内显示顺序
  createTime: Date // 创建时间
}

/** 工作项看板列 Response VO */
export interface PmsWorkItemBoardRespVO {
  id: number // 看板列编号
  name: string // 看板列名称
  statuses: PmsWorkItemStatusRespVO[] // 映射到当前列的状态列表
  items: PmsWorkItemRespVO[] // 工作项列表
}

/** 工作项导入 Response VO */
export interface PmsWorkItemImportRespVO {
  successCount: number // 导入成功数量
  failureReasons: Record<number, string> // 导入失败行及原因
}

/** 查询工作项分页 */
export const getWorkItemPage = async (params: PmsWorkItemPageReqVO) => {
  return await request.get<PageResult<PmsWorkItemRespVO>>({
    url: '/pms/pm/work-item/page',
    params
  })
}

/** 查询工作项详情 */
export const getWorkItem = async (id: number) => {
  return await request.get<PmsWorkItemRespVO>({ url: '/pms/pm/work-item/get', params: { id } })
}

/** 查询工作项看板 */
export const getWorkItemBoard = async (params: PmsWorkItemBoardReqVO) => {
  return await request.get<PmsWorkItemBoardRespVO[]>({ url: '/pms/pm/work-item/board', params })
}

/** 新增工作项 */
export const createWorkItem = async (data: PmsWorkItemSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/work-item/create', data })
}

/** 更新工作项 */
export const updateWorkItem = async (data: PmsWorkItemSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item/update', data })
}

/** 更新工作项名称 */
export const updateWorkItemName = async (id: number, name: string) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item/update-name', data: { id, name } })
}

/** 更新工作项状态 */
export const updateWorkItemStatus = async (id: number, statusId: number) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item/update-status',
    data: { id, statusId }
  })
}

/** 更新工作项所属迭代 */
export const updateWorkItemIteration = async (id: number, iterationId?: number) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item/update-iteration',
    data: { id, iterationId }
  })
}

/** 更新看板列内工作项顺序 */
export const updateWorkItemSort = async (statusId: number, workItemIds: number[]) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item/update-sort',
    data: { statusId, workItemIds }
  })
}

/** 更新待规划或迭代内工作项顺序 */
export const updateWorkItemPlanningSort = async (
  projectId: number,
  iterationId: number | undefined,
  workItemIds: number[]
) => {
  return await request.put<boolean>({
    url: '/pms/pm/work-item/update-planning-sort',
    data: { projectId, iterationId, workItemIds }
  })
}

/** 归档工作项 */
export const archiveWorkItem = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item/archive', params: { id } })
}

/** 将工作项移入回收站 */
export const recycleWorkItem = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item/recycle', params: { id } })
}

/** 恢复工作项 */
export const restoreWorkItem = async (id: number) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item/restore', params: { id } })
}

/** 彻底删除回收站中的工作项 */
export const deleteWorkItem = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/pm/work-item/delete', params: { id } })
}

/** 导出工作项 Excel */
export const exportWorkItemList = async (params: PmsWorkItemPageReqVO) => {
  return await request.download<Blob>({ url: '/pms/pm/work-item/export-excel', params })
}

/** 下载工作项导入模板 */
export const getWorkItemImportTemplate = async () => {
  return await request.download<Blob>({ url: '/pms/pm/work-item/get-import-template' })
}

/** 导入工作项 */
export const importWorkItemList = async (
  projectId: number,
  type: number,
  file: File,
  onUploadProgress?: AxiosRequestConfig['onUploadProgress']
) => {
  return await request.upload<IResponse<PmsWorkItemImportRespVO>>({
    url: '/pms/pm/work-item/import',
    params: { projectId, type },
    data: { file },
    onUploadProgress
  })
}
