import request from '@/config/axios'

/** MES 工装夹具资源新增/修改 Request VO */
export interface MesMdWorkstationToolSaveReqVO {
  id?: number // 编号
  workstationId: number // 工作站编号
  toolTypeId: number // 工具类型编号
  quantity: number // 数量
  remark?: string // 备注
}

/** MES 工装夹具资源 Response VO */
export interface MesMdWorkstationToolRespVO {
  id: number // 编号
  workstationId: number // 工作站编号
  toolTypeId: number // 工具类型编号
  toolTypeName?: string // 工具类型名称
  quantity?: number // 数量
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询工装夹具资源列表 */
export const getWorkstationToolList = async (workstationId: number) => {
  return await request.get<MesMdWorkstationToolRespVO[]>({
    url: `/mes/md-workstation-tool/list-by-workstation?workstationId=` + workstationId
  })
}

/** 新增工装夹具资源 */
export const createWorkstationTool = async (data: MesMdWorkstationToolSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md-workstation-tool/create`, data })
}

/** 修改工装夹具资源 */
export const updateWorkstationTool = async (data: MesMdWorkstationToolSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md-workstation-tool/update`, data })
}

/** 删除工装夹具资源 */
export const deleteWorkstationTool = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md-workstation-tool/delete?id=` + id })
}
