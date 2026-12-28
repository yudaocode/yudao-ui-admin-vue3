import request from '@/config/axios'

/** LMS 年度学分汇总分页 Request VO */
export interface LmsCreditSummaryPageReqVO extends PageParam {
  creditYear: number // 归属年度
  groupByDept?: boolean // 是否按部门汇总，默认按个人汇总
  deptId?: number // 部门编号，包含子部门
  nickname?: string // 学员昵称，模糊匹配
}

/** LMS 年度学分汇总 Response VO */
export interface LmsCreditSummaryRespVO {
  userId?: number // 学员用户编号，按部门汇总时为空
  nickname?: string // 学员昵称，按部门汇总时为空
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  userCount?: number // 学员人数
  reachedCount?: number // 达标人数
  totalCredit?: number // 年度学分
  targetCredit?: number // 年度目标学分
}

/** LMS 学分流水分页 Request VO */
export interface LmsCreditRecordPageReqVO extends PageParam {
  nickname?: string // 学员昵称，模糊匹配
  userId?: number // 学员用户编号
  deptId?: number // 部门编号，包含子部门
  creditYear?: number // 归属年度
  bizType?: number // 流水类型，参见 LmsCreditBizType 枚举
}

/** LMS 学分流水 Response VO */
export interface LmsCreditRecordRespVO {
  id: number // 流水编号
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  bizType: number // 流水类型
  courseId?: number // 课程编号
  courseName?: string // 课程名称
  credit: number // 学分，冲正为负
  creditYear: number // 归属年度
  gainTime: number // 获得时间
  remark?: string // 说明
  revoked?: boolean // 是否已冲正
}

/** LMS 学分补录 Request VO */
export interface LmsCreditRecordCreateReqVO {
  requestId: string // 请求编号，由前端生成，用于防止重复提交
  userId: number // 学员用户编号
  credit: number // 学分
  creditYear: number // 归属年度
  gainTime?: number // 获得时间，为空时使用当前时间
  remark: string // 补录说明
}

/** LMS 学分冲正 Request VO */
export interface LmsCreditRecordRevokeReqVO {
  id: number // 流水编号
  reason: string // 冲正原因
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

/** 补录学分 */
export const createCreditRecord = async (data: LmsCreditRecordCreateReqVO) => {
  return await request.post<number>({ url: '/lms/credit-record/create', data })
}

/** 冲正学分 */
export const revokeCreditRecord = async (data: LmsCreditRecordRevokeReqVO) => {
  return await request.post<number>({ url: '/lms/credit-record/revoke', data })
}

/** 导出年度学分汇总 */
export const exportCreditSummary = async (params: LmsCreditSummaryPageReqVO) => {
  return await request.download<Blob>({ url: '/lms/credit-record/export-excel', params })
}
