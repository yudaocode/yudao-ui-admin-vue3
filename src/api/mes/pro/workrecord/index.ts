import request from '@/config/axios'

/** MES 上下工记录流水分页 Request VO */
export interface MesProWorkRecordLogPageReqVO extends PageParam {
  userId?: number // 用户编号
  workstationId?: number // 工作站编号
  type?: number // 操作类型（1=上工 2=下工）
  createTime?: string[] // 创建时间
}

/** MES 上下工记录流水 Response VO */
export interface MesProWorkRecordLogRespVO {
  id: number // 编号
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  workstationId?: number // 工作站编号
  workstationCode?: string // 工作站编码
  workstationName?: string // 工作站名称
  type?: number // 操作类型（1=上工 2=下工）
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** MES 当前用户工作站绑定状态 Response VO */
export interface MesProWorkRecordRespVO {
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  workstationId?: number // 工作站编号
  workstationCode?: string // 工作站编码
  workstationName?: string // 工作站名称
  type?: number // 当前状态
  clockInTime?: Date // 上工时间
  clockOutTime?: Date // 下工时间
}

/** 查询工作记录流水分页 */
export const getWorkRecordLogPage = async (params: MesProWorkRecordLogPageReqVO) => {
  return await request.get<PageResult<MesProWorkRecordLogRespVO[]>>({
    url: `/mes/pro/workrecord/log/page`,
    params
  })
}

/** 查询工作记录流水 */
export const getWorkRecordLog = async (id: number) => {
  return await request.get<MesProWorkRecordLogRespVO>({
    url: `/mes/pro/workrecord/log/get?id=` + id
  })
}

/** 导出工作记录流水 Excel */
export const exportWorkRecordLog = async (params: MesProWorkRecordLogPageReqVO) => {
  return await request.download({ url: `/mes/pro/workrecord/log/export-excel`, params })
}

/** 上线（绑定工作站） */
export const clockInWorkRecord = async (workstationId: number) => {
  return await request.put<number>({
    url: `/mes/pro/workrecord/clock-in?workstationId=` + workstationId
  })
}

/** 下线（解绑工作站） */
export const clockOutWorkRecord = async () => {
  return await request.put<number>({ url: `/mes/pro/workrecord/clock-out` })
}

/** 查询当前用户绑定的工作站状态 */
export const getMyWorkRecord = async () => {
  return await request.get<MesProWorkRecordRespVO>({ url: `/mes/pro/workrecord/get-my` })
}
