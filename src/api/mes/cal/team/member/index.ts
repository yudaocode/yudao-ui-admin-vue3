import request from '@/config/axios'

/** MES 班组成员分页 Request VO */
export interface MesCalTeamMemberPageReqVO extends PageParam {
  teamId?: number // 班组编号
}

/** MES 班组成员新增 Request VO */
export interface MesCalTeamMemberSaveReqVO {
  id?: number // 班组成员编号
  teamId: number // 班组编号
  userId: number // 用户编号
  remark?: string // 备注
}

/** MES 班组成员 Response VO */
export interface MesCalTeamMemberRespVO {
  id: number // 班组成员编号
  teamId: number // 班组编号
  userId: number // 用户编号
  nickname?: string // 用户昵称
  telephone?: string // 电话
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 新增班组成员 */
export const createTeamMember = async (data: MesCalTeamMemberSaveReqVO) => {
  return await request.post<number>({ url: `/mes/cal/team-member/create`, data })
}

/** 删除班组成员 */
export const deleteTeamMember = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/cal/team-member/delete?id=` + id })
}

/** 查询班组成员分页 */
export const getTeamMemberPage = async (params: MesCalTeamMemberPageReqVO) => {
  return await request.get<PageResult<MesCalTeamMemberRespVO[]>>({
    url: `/mes/cal/team-member/page`,
    params
  })
}

/** 查询指定班组的成员列表 */
export const getTeamMemberListByTeam = async (teamId: number) => {
  return await request.get<MesCalTeamMemberRespVO[]>({
    url: `/mes/cal/team-member/list-by-team`,
    params: { teamId }
  })
}

/** 查询多个班组的成员列表 */
export const getTeamMemberListByTeamIds = async (teamIds: number[]) => {
  return await request.get<MesCalTeamMemberRespVO[]>({
    url: `/mes/cal/team-member/list-by-team`,
    params: { teamIds: teamIds.join(',') }
  })
}
