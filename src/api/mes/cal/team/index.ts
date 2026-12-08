import request from '@/config/axios'

/** MES 班组分页 Request VO */
export interface MesCalTeamPageReqVO extends PageParam {
  code?: string // 班组编码
  name?: string // 班组名称
  calendarType?: number // 班组类型
}

/** MES 班组新增/修改 Request VO */
export interface MesCalTeamSaveReqVO {
  id?: number // 班组编号
  code: string // 班组编码
  name: string // 班组名称
  calendarType: number // 班组类型
  remark?: string // 备注
}

/** MES 班组 Response VO */
export interface MesCalTeamRespVO {
  id: number // 班组编号
  code: string // 班组编码
  name: string // 班组名称
  calendarType?: number // 班组类型
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询班组分页 */
export const getTeamPage = async (params: MesCalTeamPageReqVO) => {
  return await request.get<PageResult<MesCalTeamRespVO[]>>({ url: `/mes/cal/team/page`, params })
}

/** 查询班组详情 */
export const getTeam = async (id: number) => {
  return await request.get<MesCalTeamRespVO>({ url: `/mes/cal/team/get?id=` + id })
}

/** 新增班组 */
export const createTeam = async (data: MesCalTeamSaveReqVO) => {
  return await request.post<number>({ url: `/mes/cal/team/create`, data })
}

/** 修改班组 */
export const updateTeam = async (data: MesCalTeamSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/cal/team/update`, data })
}

/** 删除班组 */
export const deleteTeam = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/cal/team/delete?id=` + id })
}

/** 获得班组列表（全量，用于下拉选择） */
export const getTeamList = async () => {
  return await request.get<MesCalTeamRespVO[]>({ url: `/mes/cal/team/list` })
}

/** 导出班组 Excel */
export const exportTeam = async (params: MesCalTeamPageReqVO) => {
  return await request.download({ url: `/mes/cal/team/export-excel`, params })
}
