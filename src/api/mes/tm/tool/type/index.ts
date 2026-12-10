import request from '@/config/axios'

/** MES 工具类型分页 Request VO */
export interface MesTmToolTypePageReqVO extends PageParam {
  code?: string // 类型编码
  name?: string // 类型名称
  maintenType?: number // 保养维护类型
}

/** MES 工具类型新增/修改 Request VO */
export interface MesTmToolTypeSaveReqVO {
  id?: number // 编号
  code: string // 类型编码
  name: string // 类型名称
  codeFlag: boolean // 是否编码管理
  maintenType?: number // 保养维护类型
  maintenPeriod?: number // 保养周期
  remark?: string // 备注
}

/** MES 工具类型 Response VO */
export interface MesTmToolTypeRespVO {
  id: number // 编号
  code: string // 类型编码
  name: string // 类型名称
  codeFlag: boolean // 是否编码管理
  maintenType?: number // 保养维护类型
  maintenPeriod?: number // 保养周期
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询工具类型分页 */
export const getToolTypePage = async (params: MesTmToolTypePageReqVO) => {
  return await request.get<PageResult<MesTmToolTypeRespVO[]>>({
    url: `/mes/tm/tool-type/page`,
    params
  })
}

/** 查询工具类型精简列表 */
export const getSimpleToolTypeList = async () => {
  return await request.get<MesTmToolTypeRespVO[]>({ url: `/mes/tm/tool-type/simple-list` })
}

/** 查询工具类型 */
export const getToolType = async (id: number) => {
  return await request.get<MesTmToolTypeRespVO>({ url: `/mes/tm/tool-type/get?id=` + id })
}

/** 新增工具类型 */
export const createToolType = async (data: MesTmToolTypeSaveReqVO) => {
  return await request.post<number>({ url: `/mes/tm/tool-type/create`, data })
}

/** 更新工具类型 */
export const updateToolType = async (data: MesTmToolTypeSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/tm/tool-type/update`, data })
}

/** 删除工具类型 */
export const deleteToolType = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/tm/tool-type/delete?id=` + id })
}

/** 导出工具类型 Excel */
export const exportToolType = async (params: MesTmToolTypePageReqVO) => {
  return await request.download({ url: `/mes/tm/tool-type/export-excel`, params })
}
