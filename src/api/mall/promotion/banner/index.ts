import request from '@/config/axios'

/** Banner 分页 Request VO */
export interface BannerPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** Banner Response VO */
export interface BannerRespVO {
  title: string // 标题
  url: string // 跳转链接
  picUrl: string // 图片地址
  position: number // position
  sort: number // 排序
  status: number // 状态
  memo?: string // 备注
  id: number // 编号
  createTime: Date // 创建时间
}

/** Banner 创建 Request VO */
export interface BannerCreateReqVO {
  title: string // 标题
  url: string // 跳转链接
  picUrl: string // 图片地址
  position: number // position
  sort: number // 排序
  status: number // 状态
  memo?: string // 备注
}

/** Banner 更新 Request VO */
export interface BannerUpdateReqVO {
  title: string // 标题
  url: string // 跳转链接
  picUrl: string // 图片地址
  position: number // position
  sort: number // 排序
  status: number // 状态
  memo?: string // 备注
  id: number // banner 编号
}

/** 查询 Banner 分页 */
export const getBannerPage = async (params: BannerPageReqVO) => {
  return await request.get<PageResult<BannerRespVO[]>>({ url: '/promotion/banner/page', params })
}

/** 查询 Banner */
export const getBanner = async (id: number) => {
  return await request.get<BannerRespVO>({ url: '/promotion/banner/get?id=' + id })
}

/** 新增 Banner */
export const createBanner = async (data: BannerCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/banner/create', data })
}

/** 更新 Banner */
export const updateBanner = async (data: BannerUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/banner/update', data })
}

/** 删除 Banner */
export const deleteBanner = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/banner/delete?id=' + id })
}
