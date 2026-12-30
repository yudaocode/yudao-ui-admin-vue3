import request from '@/config/axios'

/** LMS 学习笔记高亮颜色 */
export type LmsPortalNoteColor = 'blue' | 'green' | 'pink' | 'purple' | 'yellow'

/** LMS 学习笔记 Response VO */
export interface LmsPortalNoteRespVO {
  id: number // 笔记编号
  courseId: number // 课程编号
  lessonId: number // 课时编号
  lessonName?: string // 课时名称
  content: string // 笔记内容，纯高亮时为空串
  quoteText: string // 图文划词摘录，为空串表示无摘录
  color: string // 高亮颜色，参见 LmsPortalNoteColor
  videoTime: number // 关联的音视频播放位置，0 表示未关联，单位：秒
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** LMS 学习笔记新增 Request VO */
export interface LmsPortalNoteCreateReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
  content?: string // 笔记内容
  quoteText?: string // 图文划词摘录
  color?: string // 高亮颜色，参见 LmsPortalNoteColor
  videoTime?: number // 关联的音视频播放位置，单位：秒
}

/** LMS 学习笔记修改 Request VO */
export interface LmsPortalNoteUpdateReqVO {
  id: number // 笔记编号
  content?: string // 笔记内容
  color?: string // 高亮颜色，参见 LmsPortalNoteColor
}

/** 查询本人的学习笔记列表，课时编号为空时查询全课 */
export const getNoteList = async (courseId: number, lessonId?: number) => {
  return await request.get<LmsPortalNoteRespVO[]>({
    url: '/lms/portal/note/list',
    params: { courseId, lessonId }
  })
}

/** 新增学习笔记或高亮 */
export const createNote = async (data: LmsPortalNoteCreateReqVO) => {
  return await request.post<number>({ url: '/lms/portal/note/create', data })
}

/** 更新学习笔记 */
export const updateNote = async (data: LmsPortalNoteUpdateReqVO) => {
  return await request.put<boolean>({ url: '/lms/portal/note/update', data })
}

/** 删除学习笔记 */
export const deleteNote = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/portal/note/delete', params: { id } })
}
