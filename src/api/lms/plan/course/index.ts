import request from '@/config/axios'

/** LMS 培训计划课程保存 Request VO */
export interface LmsPlanCourseSaveReqVO {
  planId: number // 计划编号
  courses: {
    courseId: number // 课程编号
    required: boolean // 是否必修
    deadlineTime?: Date // 课程截止时间
  }[] // 课程列表，按学习顺序排列，允许为空数组
}

/** LMS 培训计划课程 Response VO */
export interface LmsPlanCourseRespVO {
  id: number // 编号
  planId: number // 计划编号
  courseId: number // 课程编号
  courseName?: string // 课程名称
  courseStatus?: number // 课程状态，参见 LmsCourseStatusEnum 枚举
  lessonCount?: number // 课时总数
  credit?: number // 完课奖励学分
  required: boolean // 是否必修
  sort: number // 学习顺序
  deadlineTime?: Date // 课程截止时间
}

/** 查询培训计划课程列表 */
export const getPlanCourseList = async (planId: number) => {
  return await request.get<LmsPlanCourseRespVO[]>({ url: '/lms/plan-course/list?planId=' + planId })
}

/** 更新培训计划课程列表 */
export const updatePlanCourseList = async (data: LmsPlanCourseSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/plan-course/update', data })
}
