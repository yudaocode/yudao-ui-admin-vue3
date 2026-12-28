import request from '@/config/axios'

/** LMS 讲师分页 Request VO */
export interface LmsLecturerPageReqVO extends PageParam {
  name?: string // 讲师姓名，模糊匹配
  external?: boolean // 是否外聘讲师
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** LMS 讲师新增/修改 Request VO */
export interface LmsLecturerSaveReqVO {
  id?: number // 讲师编号
  userId?: number // 后台用户编号，为空表示外聘讲师
  name: string // 讲师姓名
  mobile?: string // 联系电话
  position?: string // 职位或头衔
  avatar?: string // 头像地址
  introduction?: string // 讲师介绍
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** LMS 讲师更新状态 Request VO */
export interface LmsLecturerUpdateStatusReqVO {
  id: number // 讲师编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** LMS 讲师 Response VO */
export interface LmsLecturerRespVO {
  id: number // 讲师编号
  userId?: number // 后台用户编号，为空表示外聘讲师
  userNickname?: string // 后台用户昵称
  name: string // 讲师姓名
  mobile?: string // 联系电话
  position?: string // 职位或头衔
  avatar?: string // 头像地址
  introduction?: string // 讲师介绍
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  courseCount?: number // 关联课程数
  createTime: Date // 创建时间
}

/** 查询讲师分页 */
export const getLecturerPage = async (params: LmsLecturerPageReqVO) => {
  return await request.get<PageResult<LmsLecturerRespVO>>({ url: '/lms/lecturer/page', params })
}

/** 查询讲师精简列表 */
export const getSimpleLecturerList = async (status?: number) => {
  return await request.get<LmsLecturerRespVO[]>({
    url: '/lms/lecturer/simple-list',
    params: { status }
  })
}

/** 查询讲师 */
export const getLecturer = async (id: number) => {
  return await request.get<LmsLecturerRespVO | null>({ url: '/lms/lecturer/get?id=' + id })
}

/** 新增讲师 */
export const createLecturer = async (data: LmsLecturerSaveReqVO) => {
  return await request.post<number>({ url: '/lms/lecturer/create', data })
}

/** 更新讲师 */
export const updateLecturer = async (data: LmsLecturerSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/lecturer/update', data })
}

/** 更新讲师状态 */
export const updateLecturerStatus = async (data: LmsLecturerUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/lms/lecturer/update-status', data })
}

/** 删除讲师 */
export const deleteLecturer = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/lecturer/delete?id=' + id })
}
