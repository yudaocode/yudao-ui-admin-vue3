import request from '@/config/axios'

/** 知识库成员 Response VO */
export interface PmsKnowledgeLibraryMemberRespVO {
  id: number // 成员编号
  userId?: number // 用户编号
  nickname?: string // 用户姓名
  avatar?: string // 用户头像
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  parentDeptId?: number // 父部门编号
  parentDeptName?: string // 父部门名称
  level: number // 成员等级，参见 PmsKnowledgeLibraryMemberLevelEnum 枚举
}

/** 知识库成员更新项 Request VO */
export interface PmsKnowledgeLibraryUpdateMemberListMemberReqVO {
  userId?: number // 用户编号
  deptId?: number // 部门编号
  level: number // 成员等级，参见 PmsKnowledgeLibraryMemberLevelEnum 枚举
}

/** 更新知识库成员列表 Request VO */
export interface PmsKnowledgeLibraryUpdateMemberListReqVO {
  libraryId: number // 知识库编号
  members: PmsKnowledgeLibraryUpdateMemberListMemberReqVO[] // 成员列表
}

/** 查询知识库成员列表 */
export const getKnowledgeLibraryMemberList = async (libraryId: number) => {
  return await request.get<PmsKnowledgeLibraryMemberRespVO[]>({
    url: '/pms/kb/library-member/list',
    params: { libraryId }
  })
}

/** 更新知识库成员列表 */
export const updateKnowledgeLibraryMemberList = async (
  data: PmsKnowledgeLibraryUpdateMemberListReqVO
) => {
  return await request.put<boolean>({ url: '/pms/kb/library-member/update-list', data })
}

/** 退出知识库 */
export const exitKnowledgeLibrary = async (libraryId: number) => {
  return await request.delete<boolean>({
    url: '/pms/kb/library-member/exit',
    params: { libraryId }
  })
}
