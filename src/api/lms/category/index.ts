import request from '@/config/axios'

/** LMS 课程分类列表 Request VO */
export interface LmsCategoryListReqVO {
  name?: string // 分类名称，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** LMS 课程分类新增/修改 Request VO */
export interface LmsCategorySaveReqVO {
  id?: number // 分类编号
  parentId: number // 父分类编号，0 表示根分类
  name: string // 分类名称
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** LMS 课程分类 Response VO */
export interface LmsCategoryRespVO {
  id: number // 分类编号
  parentId: number // 父分类编号
  name: string // 分类名称
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询课程分类列表 */
export const getCategoryList = async (params?: LmsCategoryListReqVO) => {
  return await request.get<LmsCategoryRespVO[]>({ url: '/lms/category/list', params })
}

/** 查询课程分类精简列表 */
export const getSimpleCategoryList = async (status?: number) => {
  return await request.get<LmsCategoryRespVO[]>({
    url: '/lms/category/simple-list',
    params: { status }
  })
}

/** 查询课程分类 */
export const getCategory = async (id: number) => {
  return await request.get<LmsCategoryRespVO | null>({ url: '/lms/category/get?id=' + id })
}

/** 新增课程分类 */
export const createCategory = async (data: LmsCategorySaveReqVO) => {
  return await request.post<number>({ url: '/lms/category/create', data })
}

/** 更新课程分类 */
export const updateCategory = async (data: LmsCategorySaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/category/update', data })
}

/** 删除课程分类 */
export const deleteCategory = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/category/delete?id=' + id })
}
