import type { LmsFileRespVO } from '@/api/lms/file'

import request from '@/config/axios'

/** LMS 作业批改分页 Request VO */
export interface LmsTeachingHomeworkPageReqVO extends PageParam {
  queryAll?: boolean // 是否查看全部，需要对应权限
  courseId?: number // 课程编号
  status?: number // 作业状态，参见 LmsHomeworkStatusEnum 枚举
  latest?: boolean // 是否仅看最新一轮，默认仅看最新
  submitTime?: string[] // 提交时间
}

/** LMS 作业 Response VO */
export interface LmsHomeworkRespVO {
  id: number // 作业记录编号
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptName?: string // 部门名称
  courseId: number // 课程编号
  courseName?: string // 课程名称
  lessonId: number // 课时编号
  lessonName?: string // 课时名称
  attemptIndex: number // 提交轮次
  latest: boolean // 是否最新一轮
  question?: string // 作业要求快照
  content?: string // 学员提交正文
  attachments?: LmsFileRespVO[] // 提交附件
  submitTime: Date // 提交时间
  status: number // 作业状态，参见 LmsHomeworkStatusEnum 枚举
  score?: number // 得分
  comment?: string // 批改评语
  graderUserId?: number // 批改人用户编号
  graderNickname?: string // 批改人昵称
  gradeTime?: Date // 批改时间
}

/** LMS 作业详情 Response VO */
export interface LmsTeachingHomeworkDetailRespVO {
  homework: LmsHomeworkRespVO // 作业
  histories: LmsHomeworkRespVO[] // 全部提交轮次，按轮次倒序
  completeOnSubmit: boolean // 是否提交即完课，此时不支持退回重交
}

/** LMS 作业批改通过 Request VO */
export interface LmsTeachingHomeworkApproveReqVO {
  id: number // 作业记录编号
  score?: number // 得分
  comment?: string // 批改评语
  submitTime?: Date // 讲师看到的提交时间，学员期间修改过作业时拒绝批改
}

/** LMS 作业退回重交 Request VO */
export interface LmsTeachingHomeworkRejectReqVO {
  id: number // 作业记录编号
  comment: string // 批改评语
  submitTime?: Date // 讲师看到的提交时间，学员期间修改过作业时拒绝退回
}

/** 查询作业批改分页 */
export const getTeachingHomeworkPage = async (params: LmsTeachingHomeworkPageReqVO) => {
  return await request.get<PageResult<LmsHomeworkRespVO>>({
    url: '/lms/teaching/homework/page',
    params
  })
}

/** 查询作业详情与历史提交 */
export const getTeachingHomework = async (id: number) => {
  return await request.get<LmsTeachingHomeworkDetailRespVO>({
    url: '/lms/teaching/homework/get?id=' + id
  })
}

/** 批改通过 */
export const approveHomework = async (data: LmsTeachingHomeworkApproveReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/homework/approve', data })
}

/** 退回重交 */
export const rejectHomework = async (data: LmsTeachingHomeworkRejectReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/homework/reject', data })
}
