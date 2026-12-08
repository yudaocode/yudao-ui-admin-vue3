import request from '@/config/axios'

/** MES 班组排班列表 Request VO */
export interface MesCalTeamShiftListReqVO {
  teamId?: number // 班组编号
  teamIds?: number[] // 班组编号集合
  planId?: number // 排班计划编号
  startDay?: string // 开始日期
  endDay?: string // 结束日期
}

/** MES 班组排班 Response VO */
export interface MesCalTeamShiftRespVO {
  id: number // 编号
  planId?: number // 排班计划编号
  teamId: number // 班组编号
  teamName?: string // 班组名称
  shiftId: number // 班次编号
  shiftName?: string // 班次名称
  day: number // 日期
  sort?: number // 排序
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询班组排班列表 */
export const getTeamShiftList = async (params: MesCalTeamShiftListReqVO) => {
  return await request.get<MesCalTeamShiftRespVO[]>({ url: `/mes/cal/team-shift/list`, params })
}
