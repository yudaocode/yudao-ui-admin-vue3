import request from '@/config/axios'

/** MES 安灯呼叫记录分页 Request VO */
export interface MesProAndonRecordPageReqVO extends PageParam {
  workstationId?: number // 工作站编号
  userId?: number // 发起用户编号
  handlerUserId?: number // 处置人编号
  status?: number // 处置状态
  createTime?: string[] // 创建时间
}

/** MES 安灯呼叫记录新增 Request VO */
export interface MesProAndonRecordCreateReqVO {
  configId: number // 安灯配置编号
  workstationId: number // 工作站编号
  userId: number // 发起用户编号
  workOrderId?: number // 生产工单编号
  processId?: number // 工序编号
  remark?: string // 备注
}

/** MES 安灯呼叫记录更新 Request VO */
export interface MesProAndonRecordUpdateReqVO {
  id: number // 编号
  handleTime?: Date // 处置时间
  handlerUserId?: number // 处置人编号
  remark?: string // 备注
  status: number // 处置状态
}

/** MES 安灯呼叫记录 Response VO */
export interface MesProAndonRecordRespVO {
  id: number // 编号
  configId?: number // 安灯配置编号
  workstationId?: number // 工作站编号
  workstationCode?: string // 工作站编码
  workstationName?: string // 工作站名称
  userId?: number // 发起用户编号
  userNickname?: string // 发起人昵称
  workOrderId?: number // 生产工单编号
  workOrderCode?: string // 工单编码
  processId?: number // 工序编号
  processName?: string // 工序名称
  reason?: string // 呼叫原因
  level?: number // 级别
  status?: number // 处置状态
  handleTime?: Date // 处置时间
  handlerUserId?: number // 处置人编号
  handlerUserNickname?: string // 处置人昵称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询安灯呼叫记录分页 */
export const getAndonRecordPage = async (params: MesProAndonRecordPageReqVO) => {
  return await request.get<PageResult<MesProAndonRecordRespVO>>({
    url: `/mes/pro/andon-record/page`,
    params
  })
}

/** 查询安灯呼叫记录 */
export const getAndonRecord = async (id: number) => {
  return await request.get<MesProAndonRecordRespVO | null>({
    url: `/mes/pro/andon-record/get?id=` + id
  })
}

/** 新增安灯呼叫记录 */
export const createAndonRecord = async (data: MesProAndonRecordCreateReqVO) => {
  return await request.post<number>({ url: `/mes/pro/andon-record/create`, data })
}

/** 删除安灯呼叫记录 */
export const deleteAndonRecord = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/andon-record/delete?id=` + id })
}

/** 更新安灯呼叫记录 */
export const updateAndonRecord = async (data: MesProAndonRecordUpdateReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/andon-record/update`, data })
}

/** 导出安灯呼叫记录 Excel */
export const exportAndonRecord = async (params: MesProAndonRecordPageReqVO) => {
  return await request.download({ url: `/mes/pro/andon-record/export-excel`, params })
}
