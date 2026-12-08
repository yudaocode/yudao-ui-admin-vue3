import request from '@/config/axios'

/** MES 假期设置新增/修改 Request VO */
export interface MesCalHolidaySaveReqVO {
  id?: number // 编号
  day: number // 日期
  type: number // 日期类型
  remark?: string // 备注
}

/** MES 假期设置 Response VO */
export interface MesCalHolidayRespVO {
  id: number // 编号
  day?: number // 日期
  type?: number // 日期类型
  remark?: string // 备注
}

/** 查询假期设置列表（支持可选日期范围过滤） */
export const getHolidayList = async (params?: { startDay?: string; endDay?: string }) => {
  return await request.get<MesCalHolidayRespVO[]>({ url: `/mes/cal/holiday/list`, params })
}

/** 根据日期查询假期设置 */
export const getHolidayByDay = async (day: string) => {
  return await request.get<MesCalHolidayRespVO>({ url: `/mes/cal/holiday/get-by-day`, params: { day } })
}

/** 保存假期设置（含 upsert 逻辑） */
export const saveHoliday = async (data: MesCalHolidaySaveReqVO) => {
  return await request.post<number>({ url: `/mes/cal/holiday/save`, data })
}
