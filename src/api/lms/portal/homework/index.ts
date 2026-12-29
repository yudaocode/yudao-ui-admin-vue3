import type { LmsFileSaveReqVO } from '@/api/lms/file'
import type { LmsHomeworkRespVO } from '@/api/lms/teaching/homework'

import request from '@/config/axios'

/** LMS 学员作业 Response VO */
export interface LmsPortalHomeworkRespVO {
  question?: string // 当前作业要求
  canSubmit: boolean // 是否允许提交；最新一轮待批改时为原地修改
  completeOnSubmit: boolean // 是否提交即完课
  latest?: LmsHomeworkRespVO // 最新一轮提交，为空表示未提交
  histories: LmsHomeworkRespVO[] // 全部提交轮次，按轮次倒序
}

/** LMS 学员提交作业 Request VO */
export interface LmsPortalHomeworkSubmitReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
  content?: string // 提交正文，与附件至少填写一项
  attachments?: LmsFileSaveReqVO[] // 提交附件
}

/** 查询课时作业与历史提交 */
export const getMyHomework = async (enrollmentId: number, lessonId: number) => {
  return await request.get<LmsPortalHomeworkRespVO>({
    url: '/lms/portal/homework/get',
    params: { id: lessonId, enrollmentId }
  })
}

/** 提交作业 */
export const submitHomework = async (data: LmsPortalHomeworkSubmitReqVO) => {
  return await request.post<number>({ url: '/lms/portal/homework/submit', data })
}
