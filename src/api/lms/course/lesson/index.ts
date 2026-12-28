import request from '@/config/axios'

// TODO @AI：“1、2、3、5”、“4、6”最好写对应的枚举变量，不然后续一改，不好维护；这个也写到 agents md 里；
/** LMS 课时新增/修改 Request VO */
export interface LmsCourseLessonSaveReqVO {
  id?: number // 课时编号
  courseId: number // 课程编号
  chapterId: number // 章节编号
  name: string // 课时名称
  type: number // 课时类型，参见 LmsLessonType 枚举
  url?: string // 文件地址或外链地址，类型 1、2、3、5 必填
  subtitleUrl?: string // 字幕地址，仅视频使用
  content?: string // 图文正文或作业要求，类型 4、6 必填
  duration?: number // 音视频时长，单位：秒，类型 1、2 必填
  instructorNotes?: string // 讲师备注，仅管理端可见
}

/** LMS 课时 Response VO */
export interface LmsCourseLessonRespVO {
  id: number // 课时编号
  courseId: number // 课程编号
  chapterId: number // 章节编号
  name: string // 课时名称
  type: number // 课时类型
  url?: string // 文件地址或外链地址
  subtitleUrl?: string // 字幕地址
  content?: string // 图文正文或作业要求
  duration?: number // 音视频时长，单位：秒
  instructorNotes?: string // 讲师备注
  sort: number // 章内显示顺序
}

/** LMS 课时精简 Response VO */
// TODO @AI：按道理说，我们一般精简是不写独立的 VO，agents md 强调下，除非后端有；
export interface LmsCourseLessonSimpleRespVO {
  id: number // 课时编号
  chapterId: number // 章节编号
  name: string // 课时名称
  type: number // 课时类型
  duration?: number // 音视频时长，单位：秒
  sort: number // 章内显示顺序
}

/** LMS 课时预览 Response VO */
export interface LmsCourseLessonPreviewRespVO {
  id: number // 课时编号
  courseId: number // 课程编号
  chapterId: number // 章节编号
  name: string // 课时名称
  type: number // 课时类型
  url?: string // 短期访问地址或外链地址
  subtitleUrl?: string // 字幕短期访问地址
  content?: string // 图文正文或作业要求
  duration?: number // 音视频时长，单位：秒
}

/** 查询课时，用于编辑回显 */
export const getLesson = async (id: number) => {
  return await request.get<LmsCourseLessonRespVO>({ url: '/lms/course-lesson/get?id=' + id })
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

/** 预览课时，不产生学习记录 */
export const previewLesson = async (id: number) => {
  return await request.get<LmsCourseLessonPreviewRespVO>({
    url: '/lms/course-lesson/preview?id=' + id
  })
}
