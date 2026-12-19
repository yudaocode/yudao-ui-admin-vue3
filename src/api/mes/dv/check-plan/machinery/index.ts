import request from '@/config/axios'

/** MES 点检保养方案设备新增 Request VO */
export interface MesDvCheckPlanMachinerySaveReqVO {
  id?: number // 编号
  planId: number // 方案编号
  machineryId: number // 设备编号
  remark?: string // 备注
}

/** MES 点检保养方案设备 Response VO */
export interface MesDvCheckPlanMachineryRespVO {
  id: number // 编号
  planId: number // 方案编号
  machineryId: number // 设备编号
  machineryCode?: string // 设备编码
  machineryName?: string // 设备名称
  machineryBrand?: string // 品牌
  machinerySpecification?: string // 规格型号
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询指定方案的设备列表 */
export const getCheckPlanMachineryListByPlan = async (planId: number) => {
  return await request.get<MesDvCheckPlanMachineryRespVO[]>({
    url: `/mes/dv/check-plan-machinery/list-by-plan?planId=` + planId
  })
}

/** 新增方案设备关联 */
export const createCheckPlanMachinery = async (data: MesDvCheckPlanMachinerySaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/check-plan-machinery/create`, data })
}

/** 删除方案设备关联 */
export const deleteCheckPlanMachinery = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/check-plan-machinery/delete?id=` + id })
}
