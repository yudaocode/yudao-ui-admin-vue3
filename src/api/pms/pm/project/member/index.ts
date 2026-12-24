import request from '@/config/axios'

/** 项目成员保存项 Request VO */
export interface PmsProjectMemberSaveMemberReqVO {
  userId: number // 后台用户编号
  level: number // 成员权限级别，参见 PmsProjectMemberLevelEnum 枚举
}

/** 项目成员保存 Request VO */
export interface PmsProjectMemberSaveReqVO {
  projectId: number // 项目编号
  members: PmsProjectMemberSaveMemberReqVO[] // 项目成员列表
}

/** 项目成员 Response VO */
export interface PmsProjectMemberRespVO {
  userId: number // 后台用户编号
  nickname: string // 用户昵称
  avatar?: string // 用户头像
  status?: number // 用户状态，参见 CommonStatusEnum 枚举
  level: number // 成员权限级别，参见 PmsProjectMemberLevelEnum 枚举
  creatorStatus?: boolean // 是否项目创建人
}

/** 查询项目成员列表 */
export const getProjectMemberList = async (projectId: number) => {
  return await request.get<PmsProjectMemberRespVO[]>({
    url: '/pms/pm/project-member/list',
    params: { projectId }
  })
}

/** 更新项目成员列表 */
export const updateProjectMemberList = async (
  projectId: number,
  members: PmsProjectMemberSaveMemberReqVO[]
) => {
  return await request.put<boolean>({
    url: '/pms/pm/project-member/update-list',
    data: { projectId, members }
  })
}

/** 删除项目成员 */
export const deleteProjectMember = async (projectId: number, userId: number) => {
  return await request.delete<boolean>({
    url: '/pms/pm/project-member/delete',
    params: { projectId, userId }
  })
}

/** 退出项目 */
export const exitProject = async (projectId: number) => {
  return await request.delete<boolean>({
    url: '/pms/pm/project-member/exit',
    params: { projectId }
  })
}
