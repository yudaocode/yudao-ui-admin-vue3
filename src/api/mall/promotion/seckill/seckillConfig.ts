import request from '@/config/axios'

/** 秒杀时段分页 Request VO */
export interface SeckillConfigPageReqVO extends PageParam {
  name?: string // 秒杀时段名称
  status?: number // 状态
}

/** 秒杀时段 Response VO */
export interface SeckillConfigRespVO {
  name: string // 秒杀时段名称
  startTime: string // 开始时间点
  endTime: string // 结束时间点
  sliderPicUrls: string[] // 秒杀轮播图
  status: number // 状态
  id: number // 编号
  seckillActivityCount: number // 秒杀活动数量
  createTime: Date // 创建时间
}

/** 秒杀时段创建 Request VO */
export interface SeckillConfigCreateReqVO {
  name: string // 秒杀时段名称
  startTime: string // 开始时间点
  endTime: string // 结束时间点
  sliderPicUrls: string[] // 秒杀轮播图
  status: number // 状态
}

/** 秒杀时段更新 Request VO */
export interface SeckillConfigUpdateReqVO {
  name: string // 秒杀时段名称
  startTime: string // 开始时间点
  endTime: string // 结束时间点
  sliderPicUrls: string[] // 秒杀轮播图
  status: number // 状态
  id: number // 编号
}

/** 修改时段配置状态 Request VO */
export interface SeckillConfigUpdateStatusReqVo {
  id: number // 时段配置编号
  status: number // 状态，见 CommonStatusEnum 枚举
}

/** 获得秒杀时间段分页 */
export const getSeckillConfigPage = async (params: SeckillConfigPageReqVO) => {
  return await request.get<PageResult<SeckillConfigRespVO[]>>({
    url: '/promotion/seckill-config/page',
    params
  })
}

/** 获得所有秒杀时段列表 */
export const getSeckillConfigList = async () => {
  return await request.get<SeckillConfigRespVO[]>({ url: '/promotion/seckill-config/list' })
}

/** 获得秒杀时段 */
export const getSeckillConfig = async (id: number) => {
  return await request.get<SeckillConfigRespVO>({ url: '/promotion/seckill-config/get?id=' + id })
}

/** 创建秒杀时段 */
export const createSeckillConfig = async (data: SeckillConfigCreateReqVO) => {
  return await request.post<number>({ url: '/promotion/seckill-config/create', data })
}

/** 更新秒杀时段 */
export const updateSeckillConfig = async (data: SeckillConfigUpdateReqVO) => {
  return await request.put<boolean>({ url: '/promotion/seckill-config/update', data })
}

/** 删除秒杀时段 */
export const deleteSeckillConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/seckill-config/delete?id=' + id })
}

/** 修改时段配置状态 */
export const updateSeckillConfigStatus = async (id: number, status: number) => {
  const data = {
    id,
    status
  }
  return request.put<boolean>({ url: '/promotion/seckill-config/update-status', data: data })
}
