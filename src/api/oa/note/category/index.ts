import request from '@/config/axios'

/** OA 笔记目录 Response VO */
export interface OaNoteCategoryRespVO {
  id?: number // 目录编号
  name: string // 目录名称
  sort: number // 显示排序
  createTime?: Date // 创建时间
}

/** OA 笔记目录新增/修改 Request VO */
export interface OaNoteCategorySaveReqVO {
  id?: number // 目录编号
  name: string // 目录名称
  sort: number // 显示排序
}

/** 查询笔记目录列表 */
export const getNoteCategoryList = () => {
  return request.get<OaNoteCategoryRespVO[]>({ url: '/oa/note-category/list' })
}

/** 查询笔记目录详情 */
export const getNoteCategory = (id: number) => {
  return request.get<OaNoteCategoryRespVO>({ url: '/oa/note-category/get', params: { id } })
}

/** 查询分类精简列表 */
export const getSimpleNoteCategoryList = () => {
  return request.get<OaNoteCategoryRespVO[]>({ url: '/oa/note-category/simple-list' })
}

/** 新增笔记目录 */
export const createNoteCategory = (data: OaNoteCategorySaveReqVO) => {
  return request.post<number>({ url: '/oa/note-category/create', data })
}

/** 更新笔记目录 */
export const updateNoteCategory = (data: OaNoteCategorySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/note-category/update', data })
}

/** 删除笔记目录 */
export const deleteNoteCategory = (id: number) => {
  return request.delete<boolean>({ url: '/oa/note-category/delete', params: { id } })
}
