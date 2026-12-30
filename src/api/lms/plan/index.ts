import request from '@/config/axios'

/** LMS 培训计划分页 Request VO */
export interface LmsPlanPageReqVO extends PageParam {
  name?: string // 计划名称，模糊匹配
  status?: number // 计划状态，参见 LmsPlanStatusEnum 枚举
  trainMode?: number // 培训方式，参见 LmsPlanTrainModeEnum 枚举
  joinMode?: number // 入班方式，参见 LmsPlanJoinModeEnum 枚举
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
  trainMode?: number // 培训方式，参见 LmsPlanTrainModeEnum 枚举
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  joinMode: number // 入班方式，参见 LmsPlanJoinModeEnum 枚举
  enrollEndTime?: Date // 报名截止时间，为空时使用结束时间
  allowLateEnroll?: boolean // 开班后是否允许延迟报名
  maxCount: number // 名额上限，0 表示不限
  scopeType: number // 人群范围，参见 LmsPlanScopeTypeEnum 枚举
  scopeIds?: number[] // 部门或岗位编号列表
  enforceCourseOrder: boolean // 是否必修课按序解锁
  certificateTemplateId: number // 结业证书模板编号，0 表示不发证
  certificateValidDays: number // 结业证书有效天数，0 表示永久有效
  ownerUserId?: number // 负责人用户编号，为空时使用当前用户
  assistantUserIds?: number[] // 协作者/助教用户编号数组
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
  noticeTime?: Date // 班务公告发布时间
  trainMode: number // 培训方式，参见 LmsPlanTrainModeEnum 枚举
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  status: number // 计划状态，参见 LmsPlanStatusEnum 枚举
  publishTime?: Date // 发布时间
  joinMode: number // 入班方式，参见 LmsPlanJoinModeEnum 枚举
  enrollEndTime?: Date // 报名截止时间
  allowLateEnroll: boolean // 开班后是否允许延迟报名
  maxCount: number // 名额上限
  enrolledCount: number // 已占名额人数
  scopeType: number // 人群范围，参见 LmsPlanScopeTypeEnum 枚举
  scopeIds?: number[] // 部门或岗位编号列表
  enforceCourseOrder: boolean // 是否必修课按序解锁
  certificateTemplateId: number // 结业证书模板编号
  certificateValidDays: number // 结业证书有效天数
  sourcePlanId?: number // 来源计划编号
  ownerUserId: number // 负责人用户编号
  ownerUserNickname?: string // 负责人昵称
  assistantUserIds?: number[] // 协作者/助教用户编号数组
  assistantUserNicknames?: string[] // 协作者/助教昵称数组
  deptId: number // 归属部门编号
  deptName?: string // 归属部门名称
  createTime: Date // 创建时间
}

/** 查询培训计划分页 */
export const getPlanPage = async (params: LmsPlanPageReqVO) => {
  return await request.get<PageResult<LmsPlanRespVO>>({ url: '/lms/plan/page', params })
}

/** 查询培训计划 */
export const getPlan = async (id: number) => {
  return await request.get<LmsPlanRespVO | null>({ url: '/lms/plan/get?id=' + id })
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
export const copyPlan = async (id: number) => {
  return await request.post<number>({ url: '/lms/plan/copy?id=' + id })
}

/** 删除培训计划 */
export const deletePlan = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/plan/delete?id=' + id })
}
