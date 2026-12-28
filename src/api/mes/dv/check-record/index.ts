import request from '@/config/axios'

/** MES 设备点检记录分页 Request VO */
export interface MesDvCheckRecordPageReqVO extends PageParam {
  planId?: number // 点检计划编号
  machineryId?: number // 设备编号
  userId?: number // 点检人编号
  status?: number // 状态
  checkTime?: string[] // 点检时间
}

/** MES 设备点检记录新增/修改 Request VO */
export interface MesDvCheckRecordSaveReqVO {
  id?: number // 编号
  planId?: number // 点检计划编号
  machineryId: number // 设备编号
  checkTime: Date // 点检时间
  userId?: number // 点检人编号
  remark?: string // 备注
}

/** MES 设备点检记录 Response VO */
export interface MesDvCheckRecordRespVO {
  id: number // 编号
  planId?: number // 点检计划编号
  planName?: string // 计划名称
  planCode?: string // 计划编码
  planStartDate?: Date // 开始时间
  planEndDate?: Date // 结束日期
  planCycleType?: number // 频率类型
  planCycleCount?: number // 频率数量
  machineryId: number // 设备编号
  machineryCode?: string // 设备编码
  machineryName?: string // 设备名称
  machineryBrand?: string // 品牌
  machinerySpecification?: string // 规格型号
  checkTime: Date // 点检时间
  userId?: number // 点检人编号
  nickname?: string // 点检人名称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询设备点检记录分页 */
export const getCheckRecordPage = async (params: MesDvCheckRecordPageReqVO) => {
  return await request.get<PageResult<MesDvCheckRecordRespVO>>({
    url: `/mes/dv/check-record/page`,
    params
  })
}

/** 查询设备点检记录 */
export const getCheckRecord = async (id: number) => {
  return await request.get<MesDvCheckRecordRespVO | null>({
    url: `/mes/dv/check-record/get?id=` + id
  })
}

/** 新增设备点检记录 */
export const createCheckRecord = async (data: MesDvCheckRecordSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/check-record/create`, data })
}

/** 更新设备点检记录 */
export const updateCheckRecord = async (data: MesDvCheckRecordSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/check-record/update`, data })
}

/** 提交设备点检记录（草稿→已完成） */
export const submitCheckRecord = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/dv/check-record/submit?id=` + id })
}

/** 删除设备点检记录 */
export const deleteCheckRecord = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/check-record/delete?id=` + id })
}

/** 导出设备点检记录 Excel */
export const exportCheckRecord = async (params: MesDvCheckRecordPageReqVO) => {
  return await request.download({ url: `/mes/dv/check-record/export-excel`, params })
}
