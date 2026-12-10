import request from '@/config/axios'

/** FMS 辅助核算类别新增/修改 Request VO */
export interface FmsAuxiliaryTypeSaveReqVO {
  id?: number // 编号
  accountSetId: number // 账套编号
  name: string // 名称
}

/** FMS 辅助核算类别 Response VO */
export interface FmsAuxiliaryTypeRespVO {
  id: number // 编号
  name: string // 名称
  systemPreset: boolean // 是否系统预置
  accountSetId: number // 账套编号
  type: number // 类型，参见 FmsAuxiliaryTypeEnum 枚举
}

/** 查询辅助核算类别列表 */
export const getAuxiliaryTypeList = async (accountSetId: number) => {
  return await request.get<FmsAuxiliaryTypeRespVO[]>({
    url: '/fms/config/auxiliary-type/list',
    params: { accountSetId }
  })
}

/** 查询辅助核算类别精简列表 */
export const getSimpleAuxiliaryTypeList = async (accountSetId: number) => {
  return await request.get<FmsAuxiliaryTypeRespVO[]>({
    url: '/fms/config/auxiliary-type/simple-list',
    params: { accountSetId }
  })
}

/** 新增辅助核算类别 */
export const createAuxiliaryType = async (data: FmsAuxiliaryTypeSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/auxiliary-type/create', data })
}

/** 更新辅助核算类别 */
export const updateAuxiliaryType = async (data: FmsAuxiliaryTypeSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/auxiliary-type/update', data })
}

/** 删除辅助核算类别 */
export const deleteAuxiliaryType = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/config/auxiliary-type/delete',
    params: { accountSetId, id }
  })
}
