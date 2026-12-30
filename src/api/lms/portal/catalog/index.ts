import type { LmsCourseChapterRespVO } from '@/api/lms/course/chapter'
import type { LmsCourseLessonRespVO } from '@/api/lms/course/lesson'
import type { LmsLecturerRespVO } from '@/api/lms/lecturer'

import request from '@/config/axios'

/** LMS 课程中心课程分页 Request VO */
export interface LmsPortalCoursePageReqVO extends PageParam {
  name?: string // 课程名称，模糊匹配
  categoryId?: number // 分类编号，包含子分类
  lecturerId?: number // 讲师编号
  sortType?: number // 排序方式，参见 LmsCourseSortTypeEnum 枚举
}

/** LMS 课程中心课程 Response VO */
export interface LmsPortalCourseRespVO {
  id: number // 课程编号
  name: string // 课程名称
  categoryIds?: number[] // 分类编号数组
  categoryNames?: string[] // 分类名称数组
  coverUrl?: string // 封面图地址
  introduction?: string // 课程短简介
  credit: number // 完课奖励学分
  lessonCount: number // 课时总数
  totalDuration?: number // 课程总时长，单位：秒
  studentCount?: number // 学习人次
  publishTime?: Date // 上架时间
  upcoming?: boolean // 当前是否处于即将上线预告中
  lecturerNames?: string[] // 讲师姓名列表
  favorite: boolean // 是否已收藏
  enrollmentId?: number // 本人自主选课编号，为空表示未选课
  status?: number // 课程状态，参见 LmsCourseStatusEnum 枚举
  disableSelfLearning?: boolean // 是否禁止自主选课
  description?: string // 课程详情，富文本，仅详情返回
  sequential?: boolean // 是否按顺序解锁课时，仅详情返回
  hasCertificate?: boolean // 完课是否发证，仅详情返回
  lecturers?: LmsLecturerRespVO[] // 讲师列表，仅详情返回
  chapters?: LmsCourseChapterRespVO[] // 课程大纲，仅详情返回
}

/** LMS 课程中心讲师分页 Request VO */
export interface LmsPortalLecturerPageReqVO extends PageParam {
  name?: string // 讲师姓名，模糊匹配
}

/** LMS 开放报名计划分页 Request VO */
export interface LmsPortalPlanCatalogPageReqVO extends PageParam {
  name?: string // 计划名称，模糊匹配
}

/** LMS 开放报名计划 Response VO */
export interface LmsPortalPlanCatalogRespVO {
  id: number // 计划编号
  name: string // 计划名称
  coverUrl?: string // 封面地址
  description?: string // 简介
  trainMode: number // 培训方式，参见 LmsPlanTrainModeEnum 枚举
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  enrollEndTime: Date // 报名截止时间
  allowLateEnroll?: boolean // 开班后是否允许延迟报名
  maxCount: number // 名额上限，0 表示不限
  enrolledCount: number // 已占名额人数
  planUserStatus?: number // 本人学员状态，参见 LmsPlanUserStatusEnum 枚举，为空表示未报名
  planUserSource?: number // 本人入班来源，参见 LmsPlanUserSourceEnum 枚举
  content?: string // 计划图文详情，仅详情返回
  courses?: {
    courseId: number // 课程编号
    courseName?: string // 课程名称
    lessonCount?: number // 课时总数
    credit?: number // 完课奖励学分
    required: boolean // 是否必修
  }[] // 课程清单，仅详情返回
  schedules?: {
    title: string // 日程标题
    type: number // 排课类型，参见 LmsPlanScheduleTypeEnum 枚举
    required: boolean // 是否必到场次
    startTime: Date // 开始时间
    endTime: Date // 结束时间
    lecturerName?: string // 讲师姓名
    location?: string // 线下地点
  }[] // 排课清单，不含参会链接，仅详情返回
}

/** LMS 学习中心统一检索 Request VO */
export interface LmsPortalSearchReqVO {
  keyword: string // 检索关键词
  limit?: number // 每个分组最多返回的条数
}

/** LMS 学习中心检索课程项 VO */
export interface LmsPortalSearchCourseItemVO {
  id: number // 课程编号
  name: string // 课程名称
  coverUrl?: string // 封面图地址
  introduction?: string // 课程短简介
  lessonCount: number // 课时总数
  credit: number // 完课奖励学分
  studentCount: number // 学习人次
  upcoming?: boolean // 当前是否处于即将上线预告中
  enrollmentId?: number // 本人自主选课编号，为空表示未选课
}

/** LMS 学习中心检索课时项 VO */
export interface LmsPortalSearchLessonItemVO {
  lessonId: number // 课时编号
  lessonName: string // 课时名称
  lessonType: number // 课时类型，参见 LmsLessonTypeEnum 枚举
  duration?: number // 时长，单位：秒
  preview?: boolean // 是否允许试看
  courseId: number // 课程编号
  courseName?: string // 课程名称
  chapterName?: string // 章节名称
  snippet?: string // 正文纯文本摘要
  enrollmentId?: number // 本人选课编号，为空表示未选课
}

/** LMS 学习中心检索培训计划项 VO */
export interface LmsPortalSearchPlanItemVO {
  id: number // 计划编号
  name: string // 计划名称
  description?: string // 简介
  trainMode: number // 培训方式，参见 LmsPlanTrainModeEnum 枚举
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  enrolledCount: number // 已占名额人数
  maxCount: number // 名额上限，0 表示不限
  planUserStatus?: number // 本人学员状态，参见 LmsPlanUserStatusEnum 枚举，为空表示未报名
}

/** LMS 学习中心统一检索 Response VO */
export interface LmsPortalSearchRespVO {
  courses: LmsPortalSearchCourseItemVO[] // 课程
  lessons: LmsPortalSearchLessonItemVO[] // 课时内容
  plans: LmsPortalSearchPlanItemVO[] // 培训计划
}

/** 学习中心统一检索课程、课时正文与培训计划 */
export const searchPortalCatalog = async (params: LmsPortalSearchReqVO) => {
  return await request.get<LmsPortalSearchRespVO>({ url: '/lms/portal/catalog/search', params })
}

/** 查询开放选课的课程分页 */
export const getCatalogCoursePage = async (params: LmsPortalCoursePageReqVO) => {
  return await request.get<PageResult<LmsPortalCourseRespVO>>({
    url: '/lms/portal/catalog/course-page',
    params
  })
}

/** 查询开放选课的课程详情 */
export const getCatalogCourse = async (id: number) => {
  return await request.get<LmsPortalCourseRespVO>({
    url: '/lms/portal/catalog/get-course?id=' + id
  })
}

/** 未选课试看课时 */
export const getCatalogLessonPreview = async (courseId: number, lessonId: number) => {
  return await request.get<LmsCourseLessonRespVO>({
    url: '/lms/portal/catalog/get-lesson-preview',
    params: { courseId, lessonId }
  })
}

/** 自主选课 */
export const joinCourse = async (courseId: number) => {
  return await request.post<number>({
    url: '/lms/portal/catalog/join-course',
    params: { courseId }
  })
}

/** 查询讲师名录分页 */
export const getCatalogLecturerPage = async (params: LmsPortalLecturerPageReqVO) => {
  return await request.get<PageResult<LmsLecturerRespVO>>({
    url: '/lms/portal/catalog/lecturer-page',
    params
  })
}

/** 查询讲师主页 */
export const getCatalogLecturer = async (id: number) => {
  return await request.get<LmsLecturerRespVO>({
    url: '/lms/portal/catalog/get-lecturer?id=' + id
  })
}

/** 查询开放报名的计划分页 */
export const getCatalogPlanPage = async (params: LmsPortalPlanCatalogPageReqVO) => {
  return await request.get<PageResult<LmsPortalPlanCatalogRespVO>>({
    url: '/lms/portal/catalog/plan-page',
    params
  })
}

/** 查询开放报名的计划详情 */
export const getCatalogPlan = async (id: number) => {
  return await request.get<LmsPortalPlanCatalogRespVO>({
    url: '/lms/portal/catalog/get-plan?id=' + id
  })
}

/** 自助报名 */
export const enrollPlan = async (planId: number) => {
  return await request.post<boolean>({ url: '/lms/portal/catalog/enroll-plan', params: { planId } })
}

/** 自助退班 */
export const quitPlan = async (planId: number) => {
  return await request.put<boolean>({ url: '/lms/portal/catalog/quit-plan', params: { planId } })
}
