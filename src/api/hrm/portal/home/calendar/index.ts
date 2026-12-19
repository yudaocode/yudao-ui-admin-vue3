import type { HrmHomeCalendarItemRespVO } from '@/api/hrm/home'
import request from '@/config/axios'

export type { HrmHomeCalendarItemRespVO } from '@/api/hrm/home'

/** 获得员工端首页日历 */
export const getEmployeeHomeCalendar = async (params: { startDate: string; endDate: string }) => {
  return await request.get<HrmHomeCalendarItemRespVO[]>({
    url: '/hrm/portal/home/calendar',
    params
  })
}
