import request from '@/config/axios'

/** LMS 学员答疑分页 Request VO */
export interface LmsTeachingQaPageReqVO extends PageParam {
  queryAll?: boolean // 是否查看全部，需要对应权限
  courseId?: number // 课程编号
  content?: string // 提问内容，模糊匹配
  replied?: boolean // 是否已答复
  hidden?: boolean // 是否隐藏
}

/** LMS 课程答疑 Response VO */
export interface LmsCourseQaRespVO {
  id: number // 答疑编号
  courseId: number // 课程编号
  courseName?: string // 课程名称
  lessonId?: number // 课时编号
  lessonName?: string // 课时名称
  parentId: number // 所属提问编号
  userId: number // 发布人用户编号
  nickname?: string // 发布人昵称
  content: string // 内容
  picUrls?: string[] // 图片地址列表
  lecturerReply: boolean // 是否教学方回复
  replied?: boolean // 是否已答复
  replyCount?: number // 未隐藏回复数
  lastAskTime?: number // 最近提问或追问时间
  top?: boolean // 是否置顶
  hidden?: boolean // 是否隐藏
  hideReason?: string // 隐藏原因
  createTime: number // 发布时间
  replies?: LmsCourseQaRespVO[] // 回复列表，按发布时间升序
}

/** LMS 答疑回复 Request VO */
export interface LmsTeachingQaReplyReqVO {
  id: number // 提问编号
  content: string // 回复内容
  picUrls?: string[] // 图片地址列表
}

/** LMS 答疑置顶 Request VO */
export interface LmsTeachingQaManageReqVO {
  id: number // 提问编号
  top: boolean // 是否置顶
}

/** LMS 答疑隐藏与恢复 Request VO */
export interface LmsTeachingQaHideReqVO {
  id: number // 答疑编号
  hidden: boolean // 是否隐藏
  reason?: string // 隐藏原因，隐藏时必填
}

/** 查询学员答疑分页 */
export const getTeachingQaPage = async (params: LmsTeachingQaPageReqVO) => {
  return await request.get<PageResult<LmsCourseQaRespVO>>({ url: '/lms/teaching/qa/page', params })
}

/** 回复提问 */
export const replyQa = async (data: LmsTeachingQaReplyReqVO) => {
  return await request.post<number>({ url: '/lms/teaching/qa/reply', data })
}

/** 置顶或取消置顶提问 */
export const manageQa = async (data: LmsTeachingQaManageReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/qa/manage', data })
}

/** 隐藏或恢复答疑 */
export const hideQa = async (data: LmsTeachingQaHideReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/qa/hide', data })
}
