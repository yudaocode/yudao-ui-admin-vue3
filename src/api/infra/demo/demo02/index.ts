import request from '@/config/axios'

/** 示例分类列表 Request VO */
export interface Demo02CategoryListReqVO {
  name?: string // 名字
  parentId?: number // 父级编号
  createTime?: string[] // 创建时间
}

/** 示例分类新增/修改 Request VO */
export interface Demo02CategorySaveReqVO {
  id?: number // 编号
  name: string // 名字
  parentId: number // 父级编号
}

/** 示例分类 Response VO */
export interface Demo02CategoryRespVO {
  id: number // 编号
  name: string // 名字
  parentId: number // 父级编号
  createTime: Date // 创建时间
  children?: Demo02CategoryRespVO[] // 子分类，前端构树使用
}

/** 查询示例分类列表 */
export const getDemo02CategoryList = async (params?: Demo02CategoryListReqVO) => {
  return await request.get<Demo02CategoryRespVO[]>({ url: `/infra/demo02-category/list`, params })
}

/** 查询示例分类 */
export const getDemo02Category = async (id: number) => {
  return await request.get<Demo02CategoryRespVO>({ url: `/infra/demo02-category/get?id=` + id })
}

/** 新增示例分类 */
export const createDemo02Category = async (data: Demo02CategorySaveReqVO) => {
  return await request.post<number>({ url: `/infra/demo02-category/create`, data })
}

/** 更新示例分类 */
export const updateDemo02Category = async (data: Demo02CategorySaveReqVO) => {
  return await request.put<boolean>({ url: `/infra/demo02-category/update`, data })
}

/** 删除示例分类 */
export const deleteDemo02Category = async (id: number) => {
  return await request.delete<boolean>({ url: `/infra/demo02-category/delete?id=` + id })
}

/** 导出示例分类 Excel */
export const exportDemo02Category = async (params: Demo02CategoryListReqVO) => {
  return await request.download<Blob>({ url: `/infra/demo02-category/export-excel`, params })
}
