import request from '@/config/axios'

/** MES 排班日历查询 Request VO */
export interface MesCalCalendarListReqVO {
  startDay?: string // 开始日期
  endDay?: string // 结束日期
  queryType?: string // 查询类型：TYPE-按分类，TEAM-按班组，USER-按个人
  calendarType?: number // 班组类型（queryType=TYPE 时使用）
  teamId?: number // 班组编号（queryType=TEAM 时使用）
  userId?: number // 用户编号（queryType=USER 时使用）
}

/** MES 排班日历 Response VO */
export interface MesCalCalendarRespVO {
  day: Date // 日期
  shiftType?: number // 轮班方式
  teamShifts?: MesCalCalendarTeamShiftItemRespVO[] // 班组排班列表
}

/** 班组排班项 */
export interface MesCalCalendarTeamShiftItemRespVO {
  teamId?: number // 班组编号
  teamName?: string // 班组名称
  shiftId?: number // 班次编号
  shiftName?: string // 班次名称
  sort?: number // 排序
}

/** 排班日历 - 日历天 VO（前端将 day 归一化为 yyyy-MM-dd 后的结构） */
export interface CalCalendarDayVO extends Omit<MesCalCalendarRespVO, 'day'> {
  day: string // yyyy-MM-dd
}

/** 查询排班日历列表 */
export const getCalendarList = async (params: MesCalCalendarListReqVO) => {
  return await request.get<MesCalCalendarRespVO[]>({ url: `/mes/cal/calendar/list`, params })
}
