import request from '@/config/axios'

/** MES 设备保养记录明细分页 Request VO */
export interface MesDvMaintenRecordLinePageReqVO extends PageParam {
  recordId?: number // 保养记录ID
}

/** MES 设备保养记录明细新增/修改 Request VO */
export interface MesDvMaintenRecordLineSaveReqVO {
  id?: number // 编号
  recordId: number // 保养记录编号
  subjectId: number // 项目编号
  status: number // 保养结果
  result?: string // 异常描述
  remark?: string // 备注
}

/** MES 设备保养记录明细 Response VO */
export interface MesDvMaintenRecordLineRespVO {
  id: number // 编号
  recordId: number // 保养记录编号
  subjectId: number // 项目编号
  subjectName?: string // 项目名称
  subjectContent?: string // 项目内容
  subjectStandard?: string // 项目标准
  status: number // 保养结果
  result?: string // 异常描述
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询设备保养记录明细分页 */
export const getMaintenRecordLinePage = async (params: MesDvMaintenRecordLinePageReqVO) => {
  return await request.get<PageResult<MesDvMaintenRecordLineRespVO>>({
    url: `/mes/dv/mainten-record-line/page`,
    params
  })
}

/** 查询设备保养记录明细 */
export const getMaintenRecordLine = async (id: number) => {
  return await request.get<MesDvMaintenRecordLineRespVO | null>({
    url: `/mes/dv/mainten-record-line/get?id=` + id
  })
}

/** 新增设备保养记录明细 */
export const createMaintenRecordLine = async (data: MesDvMaintenRecordLineSaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/mainten-record-line/create`, data })
}

/** 更新设备保养记录明细 */
export const updateMaintenRecordLine = async (data: MesDvMaintenRecordLineSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/mainten-record-line/update`, data })
}

/** 删除设备保养记录明细 */
export const deleteMaintenRecordLine = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/mainten-record-line/delete?id=` + id })
}
