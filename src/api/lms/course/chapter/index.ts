import type { LmsCourseLessonSimpleRespVO } from '@/api/lms/course/lesson'

import request from '@/config/axios'

/** LMS 课程章节新增/修改 Request VO */
export interface LmsCourseChapterSaveReqVO {
  id?: number // 章节编号
  courseId: number // 课程编号
  name: string // 章节名称
  description?: string // 章节说明
}

/** LMS 课程章节 Response VO */
export interface LmsCourseChapterRespVO {
  id: number // 章节编号
  courseId: number // 课程编号
  name: string // 章节名称
  description?: string // 章节说明
  sort: number // 显示顺序
  lessons: LmsCourseLessonSimpleRespVO[] // 课时列表
}

/** 查询课程大纲 */
export const getChapterList = async (courseId: number) => {
  return await request.get<LmsCourseChapterRespVO[]>({
    url: '/lms/course-chapter/list?courseId=' + courseId
  })
}

/** 新增章节 */
export const createChapter = async (data: LmsCourseChapterSaveReqVO) => {
  return await request.post<number>({ url: '/lms/course-chapter/create', data })
}

/** 更新章节 */
export const updateChapter = async (data: LmsCourseChapterSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/course-chapter/update', data })
}

/** 删除章节 */
export const deleteChapter = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/course-chapter/delete?id=' + id })
}
