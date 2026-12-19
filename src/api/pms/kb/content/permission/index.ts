import request from '@/config/axios'

/** 知识内容协作者 Response VO */
export interface PmsKnowledgeContentPermissionMemberRespVO {
  id: number // 协作者编号
  userId?: number // 用户编号
  userName?: string // 用户昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  level: number // 协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
}

/** 知识内容协作权限 Response VO */
export interface PmsKnowledgeContentPermissionRespVO {
  id: number // 协作权限编号
  libraryId: number // 知识库编号
  openStatus: boolean // 是否公开
  openLevel: number // 公开协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  creatorUserId: number // 创建人用户编号
  currentUserLevel: number // 当前用户协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  members: PmsKnowledgeContentPermissionMemberRespVO[] // 协作者列表
}

/** 知识内容协作者保存项 Request VO */
export interface PmsKnowledgeContentPermissionUpdateMemberReqVO {
  userId?: number // 用户编号
  deptId?: number // 部门编号
  level: number // 协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
}

/** 更新知识内容协作权限 Request VO */
export interface PmsKnowledgeContentPermissionUpdateReqVO {
  id: number // 协作权限编号
  openStatus: boolean // 是否公开
  openLevel: number // 公开协作等级，参见 PmsKnowledgeContentLevelEnum 枚举
  members: PmsKnowledgeContentPermissionUpdateMemberReqVO[] // 协作者列表
}

/** 查询知识内容协作权限 */
export const getKnowledgeContentPermission = async (id: number) => {
  return await request.get<PmsKnowledgeContentPermissionRespVO>({
    url: '/pms/kb/content-permission/get',
    params: { id }
  })
}

/** 更新知识内容协作权限 */
export const updateKnowledgeContentPermission = async (
  data: PmsKnowledgeContentPermissionUpdateReqVO
) => {
  return await request.put<boolean>({ url: '/pms/kb/content-permission/update', data })
}
