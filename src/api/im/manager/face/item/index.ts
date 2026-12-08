import request from '@/config/axios'

/** 管理后台 - IM 表情包项分页 Request VO */
export interface ImFacePackItemPageReqVO extends PageParam {
  packId?: number // 所属表情包编号
  name?: string // 表情名，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举类
}

/** 管理后台 - IM 表情包项新增 / 修改 Request VO */
export interface ImFacePackItemSaveReqVO {
  id?: number // 编号（修改时必填）
  packId: number // 所属表情包编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举类（0 启用 / 1 禁用）
}

/** 管理后台 - IM 表情包项 Response VO */
export interface ImFacePackItemRespVO {
  id: number // 编号
  packId: number // 所属表情包编号
  url: string // 表情图 URL
  name?: string // 表情名
  width: number // 渲染宽度（像素）
  height: number // 渲染高度（像素）
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举类
  createTime: Date // 创建时间
}

/** 获得表情分页 */
export const getManagerFacePackItemPage = async (params: ImFacePackItemPageReqVO) => {
  return await request.get<PageResult<ImFacePackItemRespVO[]>>({
    url: '/im/manager/face-pack-item/page',
    params
  })
}

/** 获得表情详情 */
export const getManagerFacePackItem = async (id: number) => {
  return await request.get<ImFacePackItemRespVO>({
    url: '/im/manager/face-pack-item/get',
    params: { id }
  })
}

/** 新增表情 */
export const createManagerFacePackItem = async (data: ImFacePackItemSaveReqVO) => {
  return await request.post<number>({ url: '/im/manager/face-pack-item/create', data })
}

/** 修改表情 */
export const updateManagerFacePackItem = async (data: ImFacePackItemSaveReqVO) => {
  return await request.put<boolean>({ url: '/im/manager/face-pack-item/update', data })
}

/** 删除表情 */
export const deleteManagerFacePackItem = async (id: number) => {
  return await request.delete<boolean>({
    url: '/im/manager/face-pack-item/delete',
    params: { id }
  })
}

/** 批量删除表情 */
export const deleteManagerFacePackItemList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/im/manager/face-pack-item/delete-list',
    params: { ids: ids.join(',') }
  })
}
