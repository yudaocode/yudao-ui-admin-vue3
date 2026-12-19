import request from '@/config/axios'

/** MES 生产工序内容新增/修改 Request VO */
export interface MesProProcessContentSaveReqVO {
  id?: number // 编号
  processId: number // 工序编号
  sort: number // 顺序编号
  content?: string // 步骤说明
  device?: string // 辅助设备
  material?: string // 辅助材料
  docUrl?: string // 材料文档 URL
  remark?: string // 备注
}

/** MES 生产工序内容 Response VO */
export interface MesProProcessContentRespVO {
  id: number // 编号
  processId: number // 工序编号
  sort?: number // 顺序编号
  content?: string // 步骤说明
  device?: string // 辅助设备
  material?: string // 辅助材料
  docUrl?: string // 材料文档 URL
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询生产工序内容列表（按工序编号） */
export const getProcessContentListByProcessId = async (processId: number) => {
  return await request.get<MesProProcessContentRespVO[]>({
    url: `/mes/pro/process-content/list-by-process?processId=` + processId
  })
}

/** 查询生产工序内容 */
export const getProcessContent = async (id: number) => {
  return await request.get<MesProProcessContentRespVO>({
    url: `/mes/pro/process-content/get?id=` + id
  })
}

/** 新增生产工序内容 */
export const createProcessContent = async (data: MesProProcessContentSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/process-content/create`, data })
}

/** 更新生产工序内容 */
export const updateProcessContent = async (data: MesProProcessContentSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/process-content/update`, data })
}

/** 删除生产工序内容 */
export const deleteProcessContent = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/process-content/delete?id=` + id })
}
