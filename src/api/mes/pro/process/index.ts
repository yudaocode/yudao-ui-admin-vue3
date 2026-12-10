import request from '@/config/axios'

/** MES 生产工序分页 Request VO */
export interface MesProProcessPageReqVO extends PageParam {
  code?: string // 工序编码
  name?: string // 工序名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 生产工序新增/修改 Request VO */
export interface MesProProcessSaveReqVO {
  id?: number // 编号
  code: string // 工序编码
  name: string // 工序名称
  attention?: string // 工艺要求
  status: number // 状态
  remark?: string // 备注
}

/** MES 生产工序 Response VO */
export interface MesProProcessRespVO {
  id: number // 编号
  code: string // 工序编码
  name: string // 工序名称
  attention?: string // 工艺要求
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询生产工序分页 */
export const getProcessPage = async (params: MesProProcessPageReqVO) => {
  return await request.get<PageResult<MesProProcessRespVO[]>>({
    url: `/mes/pro/process/page`,
    params
  })
}

/** 查询生产工序精简列表 */
export const getSimpleProcessList = async () => {
  return await request.get<MesProProcessRespVO[]>({ url: `/mes/pro/process/simple-list` })
}

/** 查询生产工序 */
export const getProcess = async (id: number) => {
  return await request.get<MesProProcessRespVO>({ url: `/mes/pro/process/get?id=` + id })
}

/** 新增生产工序 */
export const createProcess = async (data: MesProProcessSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/process/create`, data })
}

/** 更新生产工序 */
export const updateProcess = async (data: MesProProcessSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/process/update`, data })
}

/** 删除生产工序 */
export const deleteProcess = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/process/delete?id=` + id })
}

/** 导出生产工序 Excel */
export const exportProcess = async (params: MesProProcessPageReqVO) => {
  return await request.download({ url: `/mes/pro/process/export-excel`, params })
}
