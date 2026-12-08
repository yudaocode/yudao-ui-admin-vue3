import request from '@/config/axios'

/** MES 工具台账分页 Request VO */
export interface MesTmToolPageReqVO extends PageParam {
  code?: string // 工具编码
  name?: string // 工具名称
  toolTypeId?: number // 工具类型编号
  brand?: string // 品牌
  specification?: string // 型号规格
  status?: number // 状态
}

/** MES 工具台账新增/修改 Request VO */
export interface MesTmToolSaveReqVO {
  id?: number // 编号
  code: string // 工具编码
  name: string // 工具名称
  brand?: string // 品牌
  specification?: string // 型号规格
  toolTypeId: number // 工具类型编号
  quantity: number // 数量
  availableQuantity: number // 可用数量
  maintenType?: number // 保养维护类型
  nextMaintenPeriod?: number // 下次保养周期（次数）
  nextMaintenDate?: Date // 下次保养日期
  status: number // 状态
  remark?: string // 备注
}

/** MES 工具台账 Response VO */
export interface MesTmToolRespVO {
  id: number // 编号
  code?: string // 工具编码
  name: string // 工具名称
  brand?: string // 品牌
  specification?: string // 型号规格
  toolTypeId: number // 工具类型编号
  toolTypeName?: string // 工具类型名称
  quantity: number // 数量
  availableQuantity?: number // 可用数量
  maintenType?: number // 保养维护类型
  nextMaintenPeriod?: number // 下次保养周期（次数）
  nextMaintenDate?: Date // 下次保养日期
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询工具台账分页 */
export const getToolPage = async (params: MesTmToolPageReqVO) => {
  return await request.get<PageResult<MesTmToolRespVO[]>>({ url: `/mes/tm/tool/page`, params })
}

/** 查询工具台账详情 */
export const getTool = async (id: number) => {
  return await request.get<MesTmToolRespVO>({ url: `/mes/tm/tool/get?id=` + id })
}

/** 新增工具台账 */
export const createTool = async (data: MesTmToolSaveReqVO) => {
  return await request.post<number>({ url: `/mes/tm/tool/create`, data })
}

/** 修改工具台账 */
export const updateTool = async (data: MesTmToolSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/tm/tool/update`, data })
}

/** 删除工具台账 */
export const deleteTool = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/tm/tool/delete?id=` + id })
}

/** 导出工具台账 Excel */
export const exportTool = async (params: MesTmToolPageReqVO) => {
  return await request.download({ url: `/mes/tm/tool/export-excel`, params })
}
