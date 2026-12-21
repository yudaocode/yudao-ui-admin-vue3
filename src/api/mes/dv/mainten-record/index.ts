import request from '@/config/axios'

/** MES 设备保养记录分页 Request VO */
export interface MesDvMaintenRecordPageReqVO extends PageParam {
  planId?: number // 保养计划编号
  machineryId?: number // 设备编号
  userId?: number // 保养人编号
  maintenTime?: string[] // 保养时间
}

/** MES 设备保养记录新增/修改 Request VO */
export interface MesDvMaintenRecordSaveReqVO {
  id?: number // 编号
  planId?: number // 计划编号
  machineryId: number // 设备编号
  maintenTime: Date // 保养时间
  userId?: number // 用户编号
  remark?: string // 备注
}

/** MES 设备保养记录 Response VO */
export interface MesDvMaintenRecordRespVO {
  id: number // 编号
  planId?: number // 计划编号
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
  maintenTime: Date // 保养时间
  userId?: number // 用户编号
  nickname?: string // 保养人名称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询设备保养记录分页 */
export const getMaintenRecordPage = async (params: MesDvMaintenRecordPageReqVO) => {
  return await request.get<PageResult<MesDvMaintenRecordRespVO>>({
    url: `/mes/dv/mainten-record/page`,
    params
  })
}

/** 查询设备保养记录 */
export const getMaintenRecord = async (id: number) => {
  return await request.get<MesDvMaintenRecordRespVO | null>({
    url: `/mes/dv/mainten-record/get?id=` + id
  })
}

/** 新增设备保养记录 */
export const createMaintenRecord = async (data: MesDvMaintenRecordSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/mainten-record/create`, data })
}

/** 更新设备保养记录 */
export const updateMaintenRecord = async (data: MesDvMaintenRecordSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/mainten-record/update`, data })
}

/** 提交设备保养记录（草稿→已提交） */
export const submitMaintenRecord = async (id: number) => {
  return await request.put<boolean>({ url: `/mes/dv/mainten-record/submit?id=` + id })
}

/** 删除设备保养记录 */
export const deleteMaintenRecord = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/mainten-record/delete?id=` + id })
}

/** 导出设备保养记录 Excel */
export const exportMaintenRecord = async (params: MesDvMaintenRecordPageReqVO) => {
  return await request.download({ url: `/mes/dv/mainten-record/export-excel`, params })
}
