import request from '@/config/axios'

/** LMS 培训计划分页 Request VO */
export interface LmsPlanPageReqVO extends PageParam {
  name?: string // 计划名称，模糊匹配
  status?: number // 计划状态，参见 LmsPlanStatus 枚举
  trainMode?: number // 培训方式，参见 LmsPlanTrainMode 枚举
  joinMode?: number // 入班方式，参见 LmsPlanJoinMode 枚举
  startTime?: string[] // 开始时间
}

/** LMS 培训计划新增/修改 Request VO */
export interface LmsPlanSaveReqVO {
  id?: number // 计划编号
  name: string // 计划名称
  categoryId?: number // 分类编号，0 表示未分类
  coverUrl?: string // 封面地址
  description?: string // 简介
  content?: string // 计划图文详情
  notice?: string // 班务公告
  trainMode?: number // 培训方式，参见 LmsPlanTrainMode 枚举
  startTime: number // 开始时间
  endTime: number // 结束时间
  joinMode: number // 入班方式，参见 LmsPlanJoinMode 枚举
  enrollEndTime?: number // 报名截止时间，为空时使用结束时间
  maxCount: number // 名额上限，0 表示不限
  scopeType: number // 人群范围，参见 LmsPlanScopeType 枚举
  scopeIds?: number[] // 部门或岗位编号列表
  enforceCourseOrder: boolean // 是否必修课按序解锁
  certificateTemplateId: number // 结业证书模板编号，0 表示不发证
  certificateValidDays: number // 结业证书有效天数，0 表示永久有效
  ownerUserId?: number // 负责人用户编号，为空时使用当前用户
}

/** LMS 培训计划 Response VO */
export interface LmsPlanRespVO {
  id: number // 计划编号
  name: string // 计划名称
  categoryId?: number // 分类编号
  categoryName?: string // 分类名称
  coverUrl?: string // 封面地址
  description?: string // 简介
  content?: string // 计划图文详情
  notice?: string // 班务公告
  noticeTime?: number // 班务公告发布时间
  trainMode: number // 培训方式
  startTime: number // 开始时间
  endTime: number // 结束时间
  status: number // 计划状态
  publishTime?: number // 发布时间
  joinMode: number // 入班方式
  enrollEndTime?: number // 报名截止时间
  maxCount: number // 名额上限
  enrolledCount: number // 已占名额人数
  scopeType: number // 人群范围
  scopeIds?: number[] // 部门或岗位编号列表
  enforceCourseOrder: boolean // 是否必修课按序解锁
  certificateTemplateId: number // 结业证书模板编号
  certificateValidDays: number // 结业证书有效天数
  sourcePlanId?: number // 来源计划编号
  ownerUserId: number // 负责人用户编号
  ownerUserNickname?: string // 负责人昵称
  deptId: number // 归属部门编号
  deptName?: string // 归属部门名称
  createTime: number // 创建时间
}

/** LMS 培训计划复制 Request VO */
export interface LmsPlanCopyReqVO {
  id: number // 计划编号
  name?: string // 新计划名称，为空时使用原名称加副本后缀
  startTime?: number // 新计划开始时间，为空时使用原时间
  endTime?: number // 新计划结束时间，为空时按原时长推算
}

/** 查询培训计划分页 */
export const getPlanPage = async (params: LmsPlanPageReqVO) => {
  return await request.get<PageResult<LmsPlanRespVO>>({ url: '/lms/plan/page', params })
}

/** 查询培训计划 */
export const getPlan = async (id: number) => {
  return await request.get<LmsPlanRespVO>({ url: '/lms/plan/get?id=' + id })
}

/** 新增培训计划 */
export const createPlan = async (data: LmsPlanSaveReqVO) => {
  return await request.post<number>({ url: '/lms/plan/create', data })
}

/** 更新培训计划 */
export const updatePlan = async (data: LmsPlanSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/plan/update', data })
}

/** 发布培训计划 */
export const publishPlan = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/plan/publish', data: { id } })
}

/** 结束培训计划 */
export const finishPlan = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/plan/finish', data: { id } })
}

/** 取消培训计划 */
export const cancelPlan = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/plan/cancel', data: { id } })
}

/** 复制培训计划 */
export const copyPlan = async (data: LmsPlanCopyReqVO) => {
  return await request.post<number>({ url: '/lms/plan/copy', data })
}

/** 删除培训计划 */
export const deletePlan = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/plan/delete?id=' + id })
}
