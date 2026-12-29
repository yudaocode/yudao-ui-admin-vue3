import type { LmsCourseQaRespVO } from '@/api/lms/teaching/qa'

import request from '@/config/axios'

/** LMS 学员端答疑分页 Request VO */
export interface LmsPortalQaPageReqVO extends PageParam {
  enrollmentId: number // 选课编号
  lessonId?: number // 课时编号，为空表示全部课时
}

/** LMS 学员提问 Request VO */
export interface LmsPortalQaCreateReqVO {
  enrollmentId: number // 选课编号
  lessonId?: number // 课时编号，0 表示课程级提问
  parentId?: number // 追问的提问编号，0 表示新提问
  content: string // 内容
  picUrls?: string[] // 图片地址列表
}

/** 查询课程答疑分页 */
export const getPortalQaPage = async (params: LmsPortalQaPageReqVO) => {
  return await request.get<PageResult<LmsCourseQaRespVO>>({ url: '/lms/portal/qa/page', params })
}

/** 提问或追问 */
export const createQa = async (data: LmsPortalQaCreateReqVO) => {
  return await request.post<number>({ url: '/lms/portal/qa/create', data })
}

/** 删除本人未被回复的提问 */
export const deleteQa = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/portal/qa/delete?id=' + id })
}
