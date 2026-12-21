import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import request from '@/config/axios'

/** 招聘候选人 VO */
export interface HrmRecruitCandidateRespVO {
  id?: number // 候选人编号
  name: string // 候选人姓名
  mobile: string // 手机号码
  sex?: number // 性别
  age?: number // 年龄
  email?: string // 邮箱
  postId?: number // 应聘职位编号
  postName?: string // 应聘职位名称
  postStatus?: number // 应聘职位状态
  deptId?: number // 用人部门编号
  deptName?: string // 用人部门名称
  ownerEmployeeId?: number // 招聘负责人员工编号
  ownerEmployeeName?: string // 招聘负责人姓名
  stageNumber?: number // 面试轮次
  workTime?: number // 工作年限
  education?: number // 学历
  graduateSchool?: string // 毕业院校
  latestWorkPlace?: string // 最近工作单位
  channelId?: number // 招聘渠道编号
  channelName?: string // 招聘渠道名称
  remark?: string // 备注
  status?: number // 候选人状态
  eliminate?: string // 淘汰原因
  statusUpdateTime?: Date // 状态更新时间
  entryTime?: Date // 入职时间
  resumeUrls: string[] // 简历附件地址数组
  interviewId?: number // 当前面试编号
  interviewType?: number // 面试方式
  interviewEmployeeId?: number // 主面试官员工编号
  interviewEmployeeName?: string // 主面试官姓名
  otherInterviewEmployeeIds?: number[] // 其他面试官员工编号数组
  otherInterviewEmployeeNames?: string[] // 其他面试官姓名数组
  interviewTime?: Date // 面试时间
  interviewAddress?: string // 面试地址
  interviewResult?: number // 面试结果
  employeeId?: number // 转入的员工编号
  creator?: string // 创建人用户编号
  creatorName?: string // 创建人名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** HRM 招聘候选人新增/修改 Request VO */
export interface HrmRecruitCandidateSaveReqVO {
  id?: number // 候选人编号
  name: string // 候选人姓名
  mobile: string // 手机号码
  sex?: number // 性别
  age?: number // 年龄
  email?: string // 邮箱
  postId?: number // 应聘职位编号
  workTime?: number // 工作年限
  education?: number // 学历
  graduateSchool?: string // 毕业院校
  latestWorkPlace?: string // 最近工作单位
  channelId?: number // 招聘渠道编号
  remark?: string // 备注
  resumeUrls: string[] // 简历附件地址数组
}

/** 招聘候选人状态统计 VO */
export interface HrmRecruitStatusCountRespVO {
  status: number // 候选人状态
  count: number // 候选人数量
}

/** 招聘候选人状态修改 VO */
export interface HrmRecruitCandidateUpdateStatusReqVO {
  id: number // 候选人编号
  status: number // 候选人状态
}

/** 招聘候选人职位修改 VO */
export interface HrmRecruitCandidateUpdatePostReqVO {
  id: number // 候选人编号
  postId: number // 应聘职位编号
}

/** 招聘候选人渠道修改 VO */
export interface HrmRecruitCandidateUpdateChannelReqVO {
  id: number // 候选人编号
  channelId: number // 招聘渠道编号
}

/** 招聘候选人淘汰 VO */
export interface HrmRecruitCandidateUpdateEliminateReqVO {
  id: number // 候选人编号
  eliminate: string // 淘汰原因
  remark?: string // 备注
}

/** 招聘候选人转员工 Request VO */
export interface HrmRecruitCandidateEntryReqVO extends HrmEmployeeRespVO {
  candidateId: number // 候选人编号
}

/** HRM 招聘候选人分页 Request VO */
export interface HrmRecruitCandidatePageReqVO extends PageParam {
  search?: string // 姓名、手机号码或邮箱，模糊匹配
  postId?: number // 职位编号
  ownerEmployeeId?: number // 招聘负责人员工编号
  sex?: number // 性别
  minAge?: number // 最小年龄
  maxAge?: number // 最大年龄
  minWorkTime?: number // 最小工作年限
  maxWorkTime?: number // 最大工作年限
  education?: number // 学历
  graduateSchool?: string // 毕业院校，模糊匹配
  latestWorkPlace?: string // 最近工作单位，模糊匹配
  channelId?: number // 渠道编号
  interviewEmployeeId?: number // 面试官员工编号
  interviewTime?: string[] // 面试时间
  creator?: number // 创建人用户编号
  status?: number // 候选人状态
  createTime?: string[] // 创建时间
}

/** 查询招聘候选人分页 */
export const getRecruitCandidatePage = async (params: HrmRecruitCandidatePageReqVO) => {
  return await request.get<PageResult<HrmRecruitCandidateRespVO>>({
    url: '/hrm/recruit/candidate/page',
    params
  })
}

/** 查询招聘候选人详情 */
export const getRecruitCandidate = async (id: number) => {
  return await request.get<HrmRecruitCandidateRespVO>({
    url: '/hrm/recruit/candidate/get?id=' + id
  })
}

/** 获得招聘候选人状态统计 */
export const getRecruitCandidateStatusCount = async (params: HrmRecruitCandidatePageReqVO) => {
  return await request.get<HrmRecruitStatusCountRespVO[]>({
    url: '/hrm/recruit/candidate/status-count',
    params
  })
}

/** 获得待清理的招聘候选人编号 */
export const getCleanRecruitCandidateIdList = async (statuses: number[], days: number) => {
  return await request.get<number[]>({
    url: '/hrm/recruit/candidate/clean-ids',
    params: { statuses, days }
  })
}

/** 新增招聘候选人 */
export const createRecruitCandidate = async (data: HrmRecruitCandidateSaveReqVO) => {
  return await request.post<number>({ url: '/hrm/recruit/candidate/create', data })
}

/** 更新招聘候选人 */
export const updateRecruitCandidate = async (data: HrmRecruitCandidateSaveReqVO) => {
  return await request.put<boolean>({ url: '/hrm/recruit/candidate/update', data })
}

/** 修改招聘候选人状态 */
export const updateRecruitCandidateStatus = async (data: HrmRecruitCandidateUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/hrm/recruit/candidate/update-status', data })
}

/** 修改招聘候选人应聘职位 */
export const updateRecruitCandidatePost = async (data: HrmRecruitCandidateUpdatePostReqVO) => {
  return await request.put<boolean>({ url: '/hrm/recruit/candidate/update-post', data })
}

/** 修改招聘候选人招聘渠道 */
export const updateRecruitCandidateChannel = async (
  data: HrmRecruitCandidateUpdateChannelReqVO
) => {
  return await request.put<boolean>({ url: '/hrm/recruit/candidate/update-channel', data })
}

/** 淘汰招聘候选人 */
export const eliminateRecruitCandidate = async (data: HrmRecruitCandidateUpdateEliminateReqVO) => {
  return await request.put<boolean>({ url: '/hrm/recruit/candidate/eliminate', data })
}

/** 将招聘候选人转为员工档案 */
export const convertRecruitCandidateToEmployee = async (data: HrmRecruitCandidateEntryReqVO) => {
  return await request.post<number>({ url: '/hrm/recruit/candidate/convert-employee', data })
}

/** 删除招聘候选人 */
export const deleteRecruitCandidate = async (id: number) => {
  return await request.delete<boolean>({ url: '/hrm/recruit/candidate/delete?id=' + id })
}
