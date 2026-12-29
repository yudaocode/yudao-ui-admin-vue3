import request from '@/config/axios'

/** LMS 课时新增/修改 Request VO */
export interface LmsCourseLessonSaveReqVO {
  id?: number // 课时编号
  courseId: number // 课程编号
  chapterId: number // 章节编号
  name: string // 课时名称
  type: number // 课时类型，参见 LmsLessonTypeEnum 枚举
  url?: string // 文件地址或外链地址，类型为 LmsLessonTypeEnum.VIDEO / AUDIO / PDF / LINK 时必填
  content?: string // 图文正文或作业要求，类型为 LmsLessonTypeEnum.ARTICLE / HOMEWORK 时必填
  duration?: number // 音视频时长，单位：秒，类型为 LmsLessonTypeEnum.VIDEO / AUDIO 时必填
  instructorNotes?: string // 讲师备注，仅管理端可见
  published?: boolean // 是否发布：true 已发布（学员可见），false 草稿（仅管理端可见）
  preview?: boolean // 是否允许未选课试看
  completeOnSubmit?: boolean // 作业是否提交即完课
}

/** LMS 课时 Response VO */
export interface LmsCourseLessonRespVO {
  id: number // 课时编号
  courseId: number // 课程编号
  chapterId: number // 章节编号
  name: string // 课时名称
  type: number // 课时类型，参见 LmsLessonTypeEnum 枚举
  url?: string // 文件地址或外链地址
  content?: string // 图文正文或作业要求
  duration?: number // 音视频时长，单位：秒
  instructorNotes?: string // 讲师备注，预览时不返回
  published?: boolean // 是否发布：true 已发布（学员可见），false 草稿（仅管理端可见）
  preview?: boolean // 是否允许未选课试看
  completeOnSubmit?: boolean // 作业是否提交即完课
  sort: number // 章内显示顺序
}

/** 查询课时 */
export const getLesson = async (id: number) => {
  return await request.get<LmsCourseLessonRespVO | null>({ url: '/lms/course-lesson/get?id=' + id })
}

/** 预览课时 */
export const getLessonPreview = async (id: number) => {
  return await request.get<LmsCourseLessonRespVO | null>({
    url: '/lms/course-lesson/get-preview?id=' + id
  })
}

/** 新增课时 */
export const createLesson = async (data: LmsCourseLessonSaveReqVO) => {
  return await request.post<number>({ url: '/lms/course-lesson/create', data })
}

/** 更新课时 */
export const updateLesson = async (data: LmsCourseLessonSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/course-lesson/update', data })
}

/** 删除课时 */
export const deleteLesson = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/course-lesson/delete?id=' + id })
}
