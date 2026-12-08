import request from '@/config/axios'

/** 管理后台 - IM 表情包分页 Request VO */
export interface ImFacePackPageReqVO extends PageParam {
  name?: string // 表情包名称，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举类
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 表情包新增 / 修改 Request VO */
export interface ImFacePackSaveReqVO {
  id?: number // 编号（修改时必填）
  name: string // 表情包名称
  icon?: string // 表情包图标
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举类（0 启用 / 1 禁用）
}

/** 管理后台 - IM 表情包 Response VO */
export interface ImFacePackRespVO {
  id: number // 编号
  name: string // 表情包名称
  icon?: string // 表情包图标
  sort: number // 排序
  status: number // 状态，参见 CommonStatusEnum 枚举类
  createTime: Date // 创建时间
}

/** 获得表情包分页 */
export const getManagerFacePackPage = async (params: ImFacePackPageReqVO) => {
  return await request.get<PageResult<ImFacePackRespVO[]>>({
    url: '/im/manager/face-pack/page',
    params
  })
}

/** 获得表情包详情 */
export const getManagerFacePack = async (id: number) => {
  return await request.get<ImFacePackRespVO>({ url: '/im/manager/face-pack/get', params: { id } })
}

/** 新增表情包 */
export const createManagerFacePack = async (data: ImFacePackSaveReqVO) => {
  return await request.post<number>({ url: '/im/manager/face-pack/create', data })
}

/** 修改表情包 */
export const updateManagerFacePack = async (data: ImFacePackSaveReqVO) => {
  return await request.put<boolean>({ url: '/im/manager/face-pack/update', data })
}

/** 删除表情包 */
export const deleteManagerFacePack = async (id: number) => {
  return await request.delete<boolean>({ url: '/im/manager/face-pack/delete', params: { id } })
}

/** 批量删除表情包 */
export const deleteManagerFacePackList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/im/manager/face-pack/delete-list',
    params: { ids: ids.join(',') }
  })
}
