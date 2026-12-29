import request from '@/config/axios'

/** LMS 我的课程分页 Request VO */
export interface LmsPortalMyCoursePageReqVO extends PageParam {
  name?: string // 课程名称，模糊匹配
  status?: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  onlyFavorite?: boolean // 是否仅看收藏
}

/** LMS 我的课程 Response VO */
export interface LmsPortalMyCourseRespVO {
  enrollmentId: number // 选课编号
  courseId: number // 课程编号
  courseName?: string // 课程名称
  coverUrl?: string // 封面图地址
  lessonCount?: number // 课时总数
  planId: number // 计划编号，0 表示自主选课
  planName?: string // 计划名称
  status: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  progress: number // 学习进度，单位：%
  finishedLessonCount: number // 完成课时数
  lastLessonId?: number // 最近学习课时编号
  deadline?: Date // 截止时间
  lastStudyTime?: Date // 最近学习时间
  finishTime?: Date // 完成时间
  favorite: boolean // 是否已收藏
}

/** 查询我的课程分页 */
export const getMyCoursePage = async (params: LmsPortalMyCoursePageReqVO) => {
  return await request.get<PageResult<LmsPortalMyCourseRespVO>>({
    url: '/lms/portal/course/page',
    params
  })
}
