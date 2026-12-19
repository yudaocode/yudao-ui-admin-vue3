import request from '@/config/axios'

/** MES 计划班组关联新增 Request VO */
export interface MesCalPlanTeamSaveReqVO {
  id?: number // 编号
  planId: number // 排班计划编号
  teamId: number // 班组编号
  remark?: string // 备注
}

/** MES 计划班组关联 Response VO */
export interface MesCalPlanTeamRespVO {
  id: number // 编号
  planId: number // 排班计划编号
  teamId: number // 班组编号
  teamCode?: string // 班组编码
  teamName?: string // 班组名称
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询指定排班计划的班组列表 */
export const getPlanTeamListByPlan = async (planId: number) => {
  return await request.get<MesCalPlanTeamRespVO[]>({
    url: `/mes/cal/plan-team/list-by-plan?planId=` + planId
  })
}

/** 新增计划班组关联 */
export const createPlanTeam = async (data: MesCalPlanTeamSaveReqVO) => {
  return await request.post<number>({ url: `/mes/cal/plan-team/create`, data })
}

/** 删除计划班组关联 */
export const deletePlanTeam = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/cal/plan-team/delete?id=` + id })
}
