import request from '@/config/axios'

/** 学生分页 Request VO */
export interface Demo03StudentErpPageReqVO extends PageParam {
  name?: string // 名字
  sex?: number // 性别
  description?: string // 简介
  createTime?: string[] // 创建时间
}

/** 学生新增/修改 Request VO */
export interface Demo03StudentErpSaveReqVO {
  id?: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: string | number // 出生日期
  description: string // 简介
}

/** 学生 Response VO */
export interface Demo03StudentErpRespVO {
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
export const getDemo03StudentPage = async (params: Demo03StudentErpPageReqVO) => {
  return await request.get<PageResult<Demo03StudentErpRespVO[]>>({
    url: `/infra/demo03-student-erp/page`,
    params
  })
}

/** 查询学生详情 */
export const getDemo03Student = async (id: number) => {
  return await request.get<Demo03StudentErpRespVO>({
    url: `/infra/demo03-student-erp/get?id=` + id
  })
}

/** 新增学生 */
export const createDemo03Student = async (data: Demo03StudentErpSaveReqVO) => {
  return await request.post<number>({ url: `/infra/demo03-student-erp/create`, data })
}

/** 修改学生 */
export const updateDemo03Student = async (data: Demo03StudentErpSaveReqVO) => {
  return await request.put<boolean>({ url: `/infra/demo03-student-erp/update`, data })
}

/** 删除学生 */
export const deleteDemo03Student = async (id: number) => {
  return await request.delete<boolean>({ url: `/infra/demo03-student-erp/delete?id=` + id })
}

/** 批量删除学生 */
export const deleteDemo03StudentList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/infra/demo03-student-erp/delete-list?ids=${ids.join(',')}`
  })
}

/** 导出学生 Excel */
export const exportDemo03Student = async (params: Demo03StudentErpPageReqVO) => {
  return await request.download<Blob>({ url: `/infra/demo03-student-erp/export-excel`, params })
}

// ==================== 子表（学生课程） ====================

/** 获得学生课程分页 */
export const getDemo03CoursePage = async (params: PageParam & { studentId: number }) => {
  return await request.get<PageResult<Demo03Course[]>>({
    url: `/infra/demo03-student-erp/demo03-course/page`,
    params
  })
}

/** 新增学生课程 */
export const createDemo03Course = async (data: Demo03Course) => {
  return await request.post<number>({ url: `/infra/demo03-student-erp/demo03-course/create`, data })
}

/** 修改学生课程 */
export const updateDemo03Course = async (data: Demo03Course) => {
  return await request.put<boolean>({ url: `/infra/demo03-student-erp/demo03-course/update`, data })
}

/** 删除学生课程 */
export const deleteDemo03Course = async (id: number) => {
  return await request.delete<boolean>({
    url: `/infra/demo03-student-erp/demo03-course/delete?id=` + id
  })
}

/** 批量删除学生课程 */
export const deleteDemo03CourseList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/infra/demo03-student-erp/demo03-course/delete-list?ids=${ids.join(',')}`
  })
}

/** 获得学生课程 */
export const getDemo03Course = async (id: number) => {
  return await request.get<Demo03Course>({
    url: `/infra/demo03-student-erp/demo03-course/get?id=` + id
  })
}

// ==================== 子表（学生班级） ====================

/** 获得学生班级分页 */
export const getDemo03GradePage = async (params: PageParam & { studentId: number }) => {
  return await request.get<PageResult<Demo03Grade[]>>({
    url: `/infra/demo03-student-erp/demo03-grade/page`,
    params
  })
}

/** 新增学生班级 */
export const createDemo03Grade = async (data: Demo03Grade) => {
  return await request.post<number>({ url: `/infra/demo03-student-erp/demo03-grade/create`, data })
}

/** 修改学生班级 */
export const updateDemo03Grade = async (data: Demo03Grade) => {
  return await request.put<boolean>({ url: `/infra/demo03-student-erp/demo03-grade/update`, data })
}

/** 删除学生班级 */
export const deleteDemo03Grade = async (id: number) => {
  return await request.delete<boolean>({
    url: `/infra/demo03-student-erp/demo03-grade/delete?id=` + id
  })
}

/** 批量删除学生班级 */
export const deleteDemo03GradeList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: `/infra/demo03-student-erp/demo03-grade/delete-list?ids=${ids.join(',')}`
  })
}

/** 获得学生班级 */
export const getDemo03Grade = async (id: number) => {
  return await request.get<Demo03Grade>({
    url: `/infra/demo03-student-erp/demo03-grade/get?id=` + id
  })
}
