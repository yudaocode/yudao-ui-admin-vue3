import { SolarDay } from 'tyme4ts'

export interface HrmLunarDateInfo {
  dayText: string
  monthDayText: string
}

/** 获得 HRM 日历农历信息 */
export function getHrmLunarDateInfo(value: string): HrmLunarDateInfo {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) {
    return { dayText: '', monthDayText: '' }
  }
  try {
    const solarDay = SolarDay.fromYmd(year, month, day)
    const lunarDay = solarDay.getLunarDay()
    const lunarFestival = lunarDay.getFestival()
    const solarFestival = solarDay.getFestival()
    const lunarDayName = lunarDay.getName()
    return {
      dayText: lunarFestival?.getName() || solarFestival?.getName() || lunarDayName,
      monthDayText: `${lunarDay.getLunarMonth().getName()}${lunarDayName}`
    }
  } catch {
    return { dayText: '', monthDayText: '' }
  }
}

// TODO @AI：这个应该还是 date ts 噢，只是 属于 hrm 的；