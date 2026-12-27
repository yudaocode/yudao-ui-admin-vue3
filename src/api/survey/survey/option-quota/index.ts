import request from '@/config/axios'

/** 问卷名额 Response VO */
export interface SurveyOptionQuotaRespVO {
  id: number // 名额编号
  questionKey: string // 题目标识
  type: number // 名额类型，参见 SurveyOptionQuotaTypeEnum 枚举
  itemKey: string // 名额项标识：选项为选项标识，矩阵为“rowKey:colKey”，预约为“yyyyMMdd:HHmm-HHmm”
  limitCount: number // 名额上限，0 表示关闭
  usedCount?: number | null // 已用名额，无数据权限时为空
  fullStrategy: number // 满额策略，参见 SurveyQuotaFullStrategyEnum 枚举
  removed: boolean // 对应的题目或选项是否已移除
}

/** 问卷名额批量创建 Request VO */
export interface SurveyOptionQuotaCreateListReqVO {
  surveyId: number // 问卷编号
  items: {
    questionKey: string // 题目标识
    itemKey: string // 名额项标识：选项为选项标识，矩阵为“rowKey:colKey”
    limitCount: number // 名额上限
    fullStrategy: number // 满额策略，参见 SurveyQuotaFullStrategyEnum 枚举
  }[] // 名额
}

/** 预约时段批量生成 Request VO */
export interface SurveyOptionQuotaCreateBookingListReqVO {
  surveyId: number // 问卷编号
  questionKey: string // 题目标识
  startDate: string // 开始日期，格式 yyyy-MM-dd
  endDate: string // 结束日期，格式 yyyy-MM-dd
  weekdays: number[] // 星期，1 至 7 表示周一至周日
  startTime: string // 每日开始时间，格式 HH:mm
  endTime: string // 每日结束时间，格式 HH:mm
  intervalMinutes: number // 每个时段的分钟数，5 至 720
  breakMinutes: number // 时段间隔的分钟数
  limitCount: number // 每个时段的名额
  updateExisting: boolean // 是否更新已有时段的名额，发布后须同时可编辑、可查看数据
}

/** 预约时段批量生成 Response VO */
export interface SurveyOptionQuotaCreateBookingListRespVO {
  created: number // 新增数
  updated: number // 更新数
  skipped: number // 跳过数，包含已开始的时段
}

/** 问卷名额修改 Request VO */
export interface SurveyOptionQuotaUpdateReqVO {
  id: number // 名额编号
  limitCount: number // 名额上限
  fullStrategy: number // 满额策略，参见 SurveyQuotaFullStrategyEnum 枚举
}

/** 问卷名额批量修改上限 Request VO */
export interface SurveyOptionQuotaUpdateLimitListReqVO {
  surveyId: number // 问卷编号
  ids: number[] // 名额编号数组
  limitCount: number // 名额上限
}

/** 问卷名额批量修改上限 Response VO */
export interface SurveyOptionQuotaUpdateLimitListRespVO {
  updated: number // 更新数
  conflicts: {
    questionKey: string // 题目标识
    type: number // 名额类型，参见 SurveyOptionQuotaTypeEnum 枚举
    itemKey: string // 名额项标识
    usedCount?: number | null // 已用名额，无数据权限时为空
  }[] // 新上限小于已用数的名额
}

/** 问卷名额校准 Response VO */
export interface SurveyOptionQuotaReconcileRespVO {
  questionKey: string // 题目标识
  type: number // 名额类型，参见 SurveyOptionQuotaTypeEnum 枚举
  itemKey: string // 名额项标识
  before: number // 校准前已用数
  after: number // 校准后已用数
  limitCount: number // 名额上限
}

/** 查询问卷名额列表 */
export const getSurveyOptionQuotaList = async (
  surveyId: number,
  questionKey?: string,
  options?: { signal?: AbortSignal; silent?: boolean }
) => {
  return await request.get<SurveyOptionQuotaRespVO[]>({
    url: '/survey/option-quota/list',
    params: { surveyId, questionKey },
    ...options
  })
}

/** 批量新增问卷名额 */
export const createSurveyOptionQuotaList = async (data: SurveyOptionQuotaCreateListReqVO) => {
  return await request.post<boolean>({ url: '/survey/option-quota/create-list', data })
}

/** 批量生成预约时段 */
export const createSurveyBookingQuotaList = async (
  data: SurveyOptionQuotaCreateBookingListReqVO
) => {
  return await request.post<SurveyOptionQuotaCreateBookingListRespVO>({
    url: '/survey/option-quota/create-booking-list',
    data
  })
}

/** 更新问卷名额，发布后须同时可编辑、可查看数据 */
export const updateSurveyOptionQuota = async (data: SurveyOptionQuotaUpdateReqVO) => {
  return await request.put<boolean>({ url: '/survey/option-quota/update', data })
}

/** 批量更新问卷名额上限，发布后须同时可编辑、可查看数据 */
export const updateSurveyOptionQuotaLimitList = async (
  data: SurveyOptionQuotaUpdateLimitListReqVO
) => {
  return await request.put<SurveyOptionQuotaUpdateLimitListRespVO>({
    url: '/survey/option-quota/update-limit-list',
    data
  })
}

/** 批量删除问卷名额，发布后须同时可编辑、可查看数据 */
export const deleteSurveyOptionQuotaList = async (surveyId: number, ids: number[]) => {
  return await request.delete<boolean>({
    url: '/survey/option-quota/delete-list',
    params: { surveyId, ids: ids.join(',') }
  })
}

/** 校准问卷名额已用数 */
export const reconcileSurveyOptionQuota = async (surveyId: number) => {
  return await request.post<SurveyOptionQuotaReconcileRespVO[]>({
    url: '/survey/option-quota/reconcile?surveyId=' + surveyId
  })
}
