import request from '@/config/axios'

/** MES 设备资源新增 Request VO */
export interface MesMdWorkstationMachineSaveReqVO {
  id?: number // 编号
  workstationId: number // 工作站编号
  machineryId: number // 设备编号
  quantity?: number // 数量
  remark?: string // 备注
}

/** MES 设备资源 Response VO */
export interface MesMdWorkstationMachineRespVO {
  id: number // 编号
  workstationId: number // 工作站编号
  machineryId: number // 设备编号
  machineryCode?: string // 设备编码
  machineryName?: string // 设备名称
  quantity?: number // 数量
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询设备资源列表 */
export const getWorkstationMachineList = async (workstationId: number) => {
  return await request.get<MesMdWorkstationMachineRespVO[]>({
    url: `/mes/md-workstation-machine/list-by-workstation?workstationId=` + workstationId
  })
}

/** 新增设备资源 */
export const createWorkstationMachine = async (data: MesMdWorkstationMachineSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md-workstation-machine/create`, data })
}

/** 删除设备资源 */
export const deleteWorkstationMachine = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md-workstation-machine/delete?id=` + id })
}
