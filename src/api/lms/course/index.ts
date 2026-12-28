import type { LmsFileRespVO, LmsFileSaveReqVO } from '@/api/lms/file'

import request from '@/config/axios'

/** LMS 课程分页 Request VO */
export interface LmsCoursePageReqVO extends PageParam {
  name?: string // 课程名称，模糊匹配
  categoryId?: number // 分类编号，包含子分类
  status?: number // 课程状态，参见 LmsCourseStatus 枚举
  lecturerId?: number // 讲师编号
  disableSelfLearning?: boolean // 是否禁止自主选课
  createTime?: string[] // 创建时间
}

/** LMS 课程新增/修改 Request VO */
export interface LmsCourseSaveReqVO {
  id?: number // 课程编号
  name: string // 课程名称
  categoryId: number // 分类编号
  coverUrl?: string // 封面图地址
  introduction?: string // 课程短简介
  description?: string // 课程详情，富文本
  disableSelfLearning: boolean // 是否禁止自主选课
  sequential: boolean // 是否按顺序解锁课时
  allowDrag: boolean // 是否允许拖动进度
  allowSpeed: boolean // 是否允许倍速播放
  credit: number // 完课奖励学分，0 表示不奖励
  certificateTemplateId: number // 完课证书模板编号，0 表示不发证
  certificateValidDays: number // 证书有效天数，0 表示永久有效
  attachments?: LmsFileSaveReqVO[] // 附件列表
  lecturerIds?: number[] // 讲师编号列表，第一个为主讲
  sort: number // 显示顺序
}

/** LMS 课程 Response VO */
export interface LmsCourseRespVO {
  id: number // 课程编号
  name: string // 课程名称
  categoryId: number // 分类编号
  categoryName?: string // 分类名称
  coverUrl?: string // 封面图地址
  introduction?: string // 课程短简介
  description?: string // 课程详情，富文本
  status: number // 课程状态
  publishTime?: number // 最近发布时间
  disableSelfLearning: boolean // 是否禁止自主选课
  sequential: boolean // 是否按顺序解锁课时
  allowDrag: boolean // 是否允许拖动进度
  allowSpeed: boolean // 是否允许倍速播放
  credit: number // 完课奖励学分
  certificateTemplateId: number // 完课证书模板编号
  certificateValidDays: number // 证书有效天数
  lessonCount: number // 课时总数
  attachments?: LmsFileRespVO[] // 附件列表
  lecturerIds?: number[] // 讲师编号列表
  lecturerNames?: string[] // 讲师姓名列表
  sort: number // 显示顺序
  createTime: number // 创建时间
}

/** LMS 课程更新状态 Request VO */
export interface LmsCourseUpdateStatusReqVO {
  id: number // 课程编号
  status: number // 课程状态，参见 LmsCourseStatus 枚举
}

/** LMS 课程复制 Request VO */
export interface LmsCourseCopyReqVO {
  id: number // 课程编号
  name?: string // 新课程名称，为空时使用原名称加副本后缀
}

/** LMS 课程大纲排序 - 章节 */
export interface LmsCourseOutlineSortReqVOChapter {
  id: number // 章节编号
  lessonIds: number[] // 课时编号列表，按显示顺序排列
}

/** LMS 课程大纲排序 Request VO */
export interface LmsCourseOutlineSortReqVO {
  courseId: number // 课程编号
  chapters: LmsCourseOutlineSortReqVOChapter[] // 章节列表，按显示顺序排列
}

/** 查询课程分页 */
export const getCoursePage = async (params: LmsCoursePageReqVO) => {
  return await request.get<PageResult<LmsCourseRespVO>>({ url: '/lms/course/page', params })
}

/** 查询课程 */
export const getCourse = async (id: number) => {
  return await request.get<LmsCourseRespVO>({ url: '/lms/course/get?id=' + id })
}

/** 新增课程 */
export const createCourse = async (data: LmsCourseSaveReqVO) => {
  return await request.post<number>({ url: '/lms/course/create', data })
}

/** 更新课程 */
export const updateCourse = async (data: LmsCourseSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/course/update', data })
}

/** 发布或下架课程 */
export const updateCourseStatus = async (data: LmsCourseUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/lms/course/update-status', data })
}

/** 复制课程 */
export const copyCourse = async (data: LmsCourseCopyReqVO) => {
  return await request.post<number>({ url: '/lms/course/copy', data })
}

/** 删除课程 */
export const deleteCourse = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/course/delete?id=' + id })
}

/** 保存课程大纲排序 */
export const updateCourseOutlineSort = async (data: LmsCourseOutlineSortReqVO) => {
  return await request.put<boolean>({ url: '/lms/course/update-outline-sort', data })
}
