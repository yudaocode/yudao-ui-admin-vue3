import type { LmsFileRespVO, LmsFileSaveReqVO } from '@/api/lms/file'

import request from '@/config/axios'

/** LMS 课程分页 Request VO */
export interface LmsCoursePageReqVO extends PageParam {
  name?: string // 课程名称，模糊匹配
  categoryId?: number // 分类编号，包含子分类
  status?: number // 课程状态，参见 LmsCourseStatusEnum 枚举
  lecturerId?: number // 讲师编号
  disableSelfLearning?: boolean // 是否禁止自主选课
  createTime?: string[] // 创建时间
}

/** LMS 课程新增/修改 Request VO */
export interface LmsCourseSaveReqVO {
  id?: number // 课程编号
  name: string // 课程名称
  categoryIds: number[] // 分类编号数组
  deptIds?: number[] // 可见部门编号数组，为空表示全员可见
  coverUrl?: string // 封面图地址
  introduction?: string // 课程短简介
  description?: string // 课程详情，富文本
  disableSelfLearning: boolean // 是否禁止自主选课
  publishTime?: Date // 上架时间；留空则发布时立即上架，未来时间则定时上架
  upcoming?: boolean // 是否即将上线预告
  sequential: boolean // 是否按顺序解锁课时
  allowDrag: boolean // 是否允许拖动进度
  allowSpeed: boolean // 是否允许倍速播放
  requireAcknowledgement?: boolean // 结课是否需要学员确认合规承诺
  acknowledgementText?: string // 合规承诺文案，为空时使用默认文案
  requireSignOff?: boolean // 结课是否需要讲师签字核验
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
  categoryIds: number[] // 分类编号数组
  categoryNames?: string[] // 分类名称数组
  deptIds?: number[] // 可见部门编号数组，为空表示全员可见
  deptNames?: string[] // 可见部门名称数组
  coverUrl?: string // 封面图地址
  introduction?: string // 课程短简介
  description?: string // 课程详情，富文本
  status: number // 课程状态，参见 LmsCourseStatusEnum 枚举
  publishTime?: Date // 上架时间；未来时间表示定时上架
  upcoming?: boolean // 是否即将上线预告
  disableSelfLearning: boolean // 是否禁止自主选课
  sequential: boolean // 是否按顺序解锁课时
  allowDrag: boolean // 是否允许拖动进度
  allowSpeed: boolean // 是否允许倍速播放
  requireAcknowledgement?: boolean // 结课是否需要学员确认合规承诺
  acknowledgementText?: string // 合规承诺文案，为空时使用默认文案
  requireSignOff?: boolean // 结课是否需要讲师签字核验
  credit: number // 完课奖励学分
  certificateTemplateId: number // 完课证书模板编号
  certificateValidDays: number // 证书有效天数
  lessonCount: number // 课时总数
  totalDuration: number // 课程总时长，单位：秒
  studentCount: number // 学习人次
  attachments?: LmsFileRespVO[] // 附件列表
  lecturerIds?: number[] // 讲师编号列表
  lecturerNames?: string[] // 讲师姓名列表
  sort: number // 显示顺序
  createTime: Date // 创建时间
}

/** LMS 课程更新状态 Request VO */
export interface LmsCourseUpdateStatusReqVO {
  id: number // 课程编号
  status: number // 课程状态，参见 LmsCourseStatusEnum 枚举
}

/** LMS 课程大纲排序 Request VO */
export interface LmsCourseOutlineSortReqVO {
  courseId: number // 课程编号
  chapters: {
    id: number // 章节编号
    lessonIds: number[] // 课时编号列表，按显示顺序排列
  }[] // 章节列表，按显示顺序排列
}

/** 查询课程分页 */
export const getCoursePage = async (params: LmsCoursePageReqVO) => {
  return await request.get<PageResult<LmsCourseRespVO>>({ url: '/lms/course/page', params })
}

/** 查询课程 */
export const getCourse = async (id: number) => {
  return await request.get<LmsCourseRespVO | null>({ url: '/lms/course/get?id=' + id })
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
export const copyCourse = async (id: number) => {
  return await request.post<number>({ url: '/lms/course/copy?id=' + id })
}

/** 删除课程 */
export const deleteCourse = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/course/delete?id=' + id })
}

/** 更新课程大纲排序 */
export const updateCourseOutlineSort = async (data: LmsCourseOutlineSortReqVO) => {
  return await request.put<boolean>({ url: '/lms/course/update-outline-sort', data })
}

/** 学员视角试学：为本人创建或获取试学选课，返回试学选课编号 */
export const previewEnrollCourse = async (id: number) => {
  return await request.post<number>({ url: '/lms/course/preview-enroll?id=' + id })
}

/** 重置本人的试学进度与作业提交记录 */
export const resetCoursePreview = async (id: number) => {
  return await request.post<boolean>({ url: '/lms/course/preview-reset?id=' + id })
}

/** 导出课程包 ZIP */
export const exportCoursePackage = async (id: number) => {
  return await request.download<Blob>({ url: '/lms/course/export-package', params: { id } })
}

/** 导入课程包 ZIP，生成草稿课程，返回新课程编号 */
export const importCoursePackage = async (file: File) => {
  const data = new FormData()
  data.append('file', file)
  const res = await request.upload<IResponse<number>>({ url: '/lms/course/import-package', data })
  return res.data
}
