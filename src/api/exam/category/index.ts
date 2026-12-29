import request from '@/config/axios'

/** 考试分类新增/修改 Request VO */
export interface ExamCategorySaveReqVO {
  id?: number // 编号
  parentId: number // 父级编号，0 表示顶级
  type: number // 类型，参见 ExamCategoryTypeEnum 枚举
  name: string // 名称
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 考试分类 Response VO */
export interface ExamCategoryRespVO {
  id: number // 编号
  parentId: number // 父级编号，0 表示顶级
  type: number // 类型，参见 ExamCategoryTypeEnum 枚举
  name: string // 名称
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  usedCount?: number // 直接关联的数据条数，不含下级分类
  createTime: Date // 创建时间
  children?: ExamCategoryRespVO[] // 下级分类，前端构树使用
}

/** 考试分类列表 Request VO */
export interface ExamCategoryListReqVO {
  type: number // 类型，参见 ExamCategoryTypeEnum 枚举
  name?: string // 名称
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增考试分类 */
export const createCategory = async (data: ExamCategorySaveReqVO) => {
  return await request.post<number>({ url: '/exam/category/create', data })
}

/** 更新考试分类 */
export const updateCategory = async (data: ExamCategorySaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/category/update', data })
}

/** 更新考试分类状态 */
export const updateCategoryStatus = async (id: number, status: number) => {
  return await request.put<boolean>({ url: '/exam/category/update-status', data: { id, status } })
}

/** 删除考试分类 */
export const deleteCategory = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/category/delete?id=' + id })
}

/** 查询考试分类 */
export const getCategory = async (id: number) => {
  return await request.get<ExamCategoryRespVO | null>({ url: '/exam/category/get?id=' + id })
}

/** 查询考试分类列表 */
export const getCategoryList = async (params: ExamCategoryListReqVO) => {
  return await request.get<ExamCategoryRespVO[]>({ url: '/exam/category/list', params })
}

/** 查询考试分类精简列表；不传 status 时，包含启用与停用的分类 */
export const getSimpleCategoryList = async (type: number, status?: number) => {
  return await request.get<ExamCategoryRespVO[]>({
    url: '/exam/category/simple-list',
    params: { type, status }
  })
}
