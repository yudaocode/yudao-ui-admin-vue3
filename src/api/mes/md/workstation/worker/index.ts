import request from '@/config/axios'

/** MES 人力资源新增/修改 Request VO */
export interface MesMdWorkstationWorkerSaveReqVO {
  id?: number // 编号
  workstationId: number // 工作站编号
  postId: number // 岗位编号
  quantity: number // 数量
  remark?: string // 备注
}

/** MES 人力资源 Response VO */
export interface MesMdWorkstationWorkerRespVO {
  id: number // 编号
  workstationId: number // 工作站编号
  postId: number // 岗位编号
  postName?: string // 岗位名称
  quantity?: number // 数量
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询人力资源列表 */
export const getWorkstationWorkerList = async (workstationId: number) => {
  return await request.get<MesMdWorkstationWorkerRespVO[]>({
    url: `/mes/md-workstation-worker/list-by-workstation?workstationId=` + workstationId
  })
}

/** 新增人力资源 */
export const createWorkstationWorker = async (data: MesMdWorkstationWorkerSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md-workstation-worker/create`, data })
}

/** 更新人力资源 */
export const updateWorkstationWorker = async (data: MesMdWorkstationWorkerSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md-workstation-worker/update`, data })
}

/** 删除人力资源 */
export const deleteWorkstationWorker = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md-workstation-worker/delete?id=` + id })
}
