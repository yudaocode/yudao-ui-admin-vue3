import request from '@/config/axios'

/** 学生分页 Request VO */
export interface Demo03StudentNormalPageReqVO extends PageParam {
  name?: string // 名字
  sex?: number // 性别
  description?: string // 简介
  createTime?: string[] // 创建时间
}

/** 学生新增/修改 Request VO */
export interface Demo03StudentNormalSaveReqVO {
  id?: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: string | number // 出生日期
  description: string // 简介
  demo03courses?: Demo03Course[] // 学生课程列表（提交键名沿用现有写法）
  demo03grade?: Demo03Grade // 学生班级（提交键名沿用现有写法）
}

/** 学生 Response VO */
export interface Demo03StudentNormalRespVO {
  id: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: string | number // 出生日期
  description: string // 简介
  createTime: Date // 创建时间
}

/** 学生课程（后端直接使用 Demo03CourseDO） */
export interface Demo03Course {
  id?: number // 编号
  studentId?: number // 学生编号
  name?: string // 名字
  score?: number // 分数
}

/** 学生班级（后端直接使用 Demo03GradeDO） */
export interface Demo03Grade {
  id?: number // 编号
  studentId?: number // 学生编号
  name?: string // 名字
  teacher?: string // 班主任
}

/** 查询学生分页 */
export const getDemo03StudentPage = async (params: Demo03StudentNormalPageReqVO) => {
  return await request.get<PageResult<Demo03StudentNormalRespVO[]>>({
    url: `/infra/demo03-student-normal/page`,
    params
  })
}

/** 查询学生详情 */
export const getDemo03Student = async (id: number) => {
  return await request.get<Demo03StudentNormalRespVO>({
    url: `/infra/demo03-student-normal/get?id=` + id
  })
}

/** 新增学生 */
export const createDemo03Student = async (data: Demo03StudentNormalSaveReqVO) => {
  return await request.post<number>({ url: `/infra/demo03-student-normal/create`, data })
}

/** 修改学生 */
export const updateDemo03Student = async (data: Demo03StudentNormalSaveReqVO) => {
  return await request.put<boolean>({ url: `/infra/demo03-student-normal/update`, data })
}

/** 删除学生 */
export const deleteDemo03Student = async (id: number) => {
  return await request.delete<boolean>({ url: `/infra/demo03-student-normal/delete?id=` + id })
}

/** 批量删除学生 */
export const deleteDemo03StudentList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/infra/demo03-student-normal/delete-list?ids=${ids.join(',')}`
  })
}

/** 导出学生 Excel */
export const exportDemo03Student = async (params: Demo03StudentNormalPageReqVO) => {
  return await request.download<Blob>({ url: `/infra/demo03-student-normal/export-excel`, params })
}

// ==================== 子表（学生课程） ====================

/** 获得学生课程列表 */
export const getDemo03CourseListByStudentId = async (studentId: number) => {
  return await request.get<Demo03Course[]>({
    url: `/infra/demo03-student-normal/demo03-course/list-by-student-id?studentId=` + studentId
  })
}

// ==================== 子表（学生班级） ====================

/** 获得学生班级 */
export const getDemo03GradeByStudentId = async (studentId: number) => {
  return await request.get<Demo03Grade>({
    url: `/infra/demo03-student-normal/demo03-grade/get-by-student-id?studentId=` + studentId
  })
}
