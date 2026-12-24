import request from '@/config/axios'

/** 流程分类分页查询 Request VO */
export interface BpmCategoryPageReqVO extends PageParam {
  name?: string // 分类名
  code?: string // 分类标志
  status?: number // 分类状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 流程分类新增/修改 Request VO */
export interface BpmCategorySaveReqVO {
  id?: number // 分类编号
  name: string // 分类名
  description?: string // 分类描述
  code: string // 分类标志
  status: number // 分类状态，参见 CommonStatusEnum 枚举
  sort: number // 分类排序
}

/** 流程分类 Response VO */
export interface BpmCategoryRespVO {
  id: number // 分类编号
  name: string // 分类名
  code: string // 分类标志
  description?: string // 分类描述
  status: number // 分类状态，参见 CommonStatusEnum 枚举
  sort: number // 分类排序
  createTime?: Date // 创建时间
}

/** 查询流程分类分页 */
export const getCategoryPage = async (params: BpmCategoryPageReqVO) => {
  return await request.get<PageResult<BpmCategoryRespVO>>({ url: `/bpm/category/page`, params })
}

/** 查询流程分类精简列表 */
export const getSimpleCategoryList = async (status?: number) => {
  return await request.get<BpmCategoryRespVO[]>({
    url: `/bpm/category/simple-list`,
    params: { status }
  })
}

/** 查询流程分类 */
export const getCategory = async (id: number) => {
  return await request.get<BpmCategoryRespVO>({ url: `/bpm/category/get?id=` + id })
}

/** 新增流程分类 */
export const createCategory = async (data: BpmCategorySaveReqVO) => {
  return await request.post<number>({ url: `/bpm/category/create`, data })
}

/** 更新流程分类 */
export const updateCategory = async (data: BpmCategorySaveReqVO) => {
  return await request.put<boolean>({ url: `/bpm/category/update`, data })
}

/** 批量更新流程分类排序 */
export const updateCategorySortBatch = async (ids: number[]) => {
  return await request.put<boolean>({
    url: `/bpm/category/update-sort-batch`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 删除流程分类 */
export const deleteCategory = async (id: number) => {
  return await request.delete<boolean>({ url: `/bpm/category/delete?id=` + id })
}
