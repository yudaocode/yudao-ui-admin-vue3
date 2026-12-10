import request from '@/config/axios'

/** 项目分组新增/修改 Request VO */
export interface PmsProjectGroupSaveReqVO {
  id?: number // 项目分组编号
  name: string // 分组名称
}

/** 项目分组排序项 Request VO */
export interface PmsProjectGroupSortItemReqVO {
  id: number // 项目分组编号
  sort: number // 显示顺序
}

/** 项目分组排序 Request VO */
export interface PmsProjectGroupSortReqVO {
  items: PmsProjectGroupSortItemReqVO[] // 项目分组排序项
}

/** 项目移动分组 Request VO */
export interface PmsProjectGroupMoveReqVO {
  projectId: number // 项目编号
  groupId?: number // 目标项目分组编号；不传表示移动到未分组
}

/** 项目分组 Response VO */
export interface PmsProjectGroupRespVO {
  id: number // 项目分组编号
  name: string // 分组名称
  sort: number // 显示顺序
  type: number // 分组类型，参见 PmsProjectGroupTypeEnum 枚举
  createTime?: number // 创建时间
  projectCount: number // 项目数量
}

/** 查询项目分组列表 */
export const getProjectGroupList = async () => {
  return await request.get<PmsProjectGroupRespVO[]>({ url: '/pms/pm/project-group/list' })
}

/** 新增项目分组 */
export const createProjectGroup = async (data: PmsProjectGroupSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/project-group/create', data })
}

/** 更新项目分组 */
export const updateProjectGroup = async (data: PmsProjectGroupSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/project-group/update', data })
}

/** 更新项目分组排序 */
export const updateProjectGroupSort = async (items: PmsProjectGroupSortItemReqVO[]) => {
  return await request.put<boolean>({ url: '/pms/pm/project-group/update-sort', data: { items } })
}

/** 删除项目分组 */
export const deleteProjectGroup = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/pm/project-group/delete', params: { id } })
}

/** 移动项目到个人分组 */
export const moveProjectToGroup = async (data: PmsProjectGroupMoveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/project-group/move-project', data })
}
