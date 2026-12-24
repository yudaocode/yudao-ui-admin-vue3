import request from '@/config/axios'

/** 岗位分页 Request VO */
export interface PostPageReqVO extends PageParam {
  code?: string // 岗位编码，模糊匹配
  name?: string // 岗位名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举
}

/** 岗位创建/修改 Request VO */
export interface PostSaveReqVO {
  id?: number // 岗位编号
  name: string // 岗位名称
  code: string // 岗位编码
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 岗位信息 Response VO */
export interface PostRespVO {
  id: number // 岗位序号
  name: string // 岗位名称
  code: string // 岗位编码
  sort: number // 显示顺序
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 岗位信息的精简 Response VO */
export interface PostSimpleRespVO {
  id: number // 岗位序号
  name: string // 岗位名称
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 查询岗位分页 */
export const getPostPage = async (params: PostPageReqVO) => {
  return await request.get<PageResult<PostRespVO>>({ url: '/system/post/page', params })
}

/** 查询岗位精简列表 */
export const getSimplePostList = async () => {
  return await request.get<PostSimpleRespVO[]>({ url: '/system/post/simple-list' })
}

/** 查询岗位 */
export const getPost = async (id: number) => {
  return await request.get<PostRespVO>({ url: '/system/post/get?id=' + id })
}

/** 新增岗位 */
export const createPost = async (data: PostSaveReqVO) => {
  return await request.post<number>({ url: '/system/post/create', data })
}

/** 更新岗位 */
export const updatePost = async (data: PostSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/post/update', data })
}

/** 删除岗位 */
export const deletePost = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/post/delete?id=' + id })
}

/** 批量删除岗位 */
export const deletePostList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/post/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出岗位 Excel */
export const exportPost = async (params: PostPageReqVO) => {
  return await request.download<Blob>({ url: '/system/post/export-excel', params })
}
