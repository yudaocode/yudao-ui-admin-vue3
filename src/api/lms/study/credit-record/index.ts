import request from '@/config/axios'

/** LMS 年度学分汇总分页 Request VO */
export interface LmsCreditSummaryPageReqVO extends PageParam {
  creditYear: number // 归属年度
  deptId?: number // 部门编号，包含子部门
  nickname?: string // 学员昵称，模糊匹配
}

/** LMS 年度学分汇总 Response VO */
export interface LmsCreditSummaryRespVO {
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  totalCredit: number // 年度学分
}

/** LMS 学分流水分页 Request VO */
export interface LmsCreditRecordPageReqVO extends PageParam {
  nickname?: string // 学员昵称，模糊匹配
  userId?: number // 学员用户编号
  deptId?: number // 部门编号，包含子部门
  creditYear?: number // 归属年度
  bizType?: number // 流水类型，参见 LmsCreditBizTypeEnum 枚举
}

/** LMS 学分流水 Response VO */
export interface LmsCreditRecordRespVO {
  id: number // 流水编号
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  bizType: number // 流水类型，参见 LmsCreditBizTypeEnum 枚举
  courseId?: number // 课程编号
  courseName?: string // 课程名称
  credit: number // 学分，扣减为负
  creditYear: number // 归属年度
  gainTime: Date // 获得时间
  remark?: string // 说明
}

/** LMS 学分调整 Request VO */
export interface LmsCreditRecordCreateReqVO {
  userId: number // 学员用户编号
  credit: number // 学分，正数为增加，负数为扣减，不允许为 0
  creditYear: number // 归属年度
  gainTime?: Date // 获得时间，为空时使用当前时间
  remark: string // 调整说明
}

/** 查询年度学分汇总分页 */
export const getCreditSummaryPage = async (params: LmsCreditSummaryPageReqVO) => {
  return await request.get<PageResult<LmsCreditSummaryRespVO>>({
    url: '/lms/credit-record/summary-page',
    params
  })
}

/** 查询学分流水分页 */
export const getCreditRecordPage = async (params: LmsCreditRecordPageReqVO) => {
  return await request.get<PageResult<LmsCreditRecordRespVO>>({
    url: '/lms/credit-record/page',
    params
  })
}

/** 调整学分 */
export const createCreditRecord = async (data: LmsCreditRecordCreateReqVO) => {
  return await request.post<number>({ url: '/lms/credit-record/create', data })
}

/** 导出年度学分汇总 Excel */
export const exportCreditSummary = async (params: LmsCreditSummaryPageReqVO) => {
  return await request.download<Blob>({ url: '/lms/credit-record/export-excel', params })
}
