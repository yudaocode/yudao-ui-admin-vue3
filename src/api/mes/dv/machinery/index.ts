import request from '@/config/axios'

/** MES 设备台账分页 Request VO */
export interface MesDvMachineryPageReqVO extends PageParam {
  code?: string // 设备编码
  name?: string // 设备名称
  brand?: string // 品牌
  machineryTypeId?: number // 设备类型编号
  machineryTypeIds?: number[] // 设备类型编号列表（含子类型，由后端自动填充）
  workshopId?: number // 所属车间编号
  status?: number // 设备状态
}

/** MES 设备台账新增/修改 Request VO */
export interface MesDvMachinerySaveReqVO {
  id?: number // 编号
  code: string // 设备编码
  name: string // 设备名称
  brand?: string // 品牌
  specification?: string // 规格型号
  machineryTypeId: number // 设备类型编号
  workshopId: number // 所属车间编号
  status: number // 设备状态
  lastMaintenTime?: Date // 最近保养时间
  lastCheckTime?: Date // 最近点检时间
  remark?: string // 备注
}

/** MES 设备台账 Response VO */
export interface MesDvMachineryRespVO {
  id: number // 编号
  code: string // 设备编码
  name: string // 设备名称
  brand?: string // 品牌
  specification?: string // 规格型号
  machineryTypeId: number // 设备类型编号
  machineryTypeName?: string // 设备类型名称
  workshopId: number // 所属车间编号
  workshopName?: string // 所属车间名称
  status: number // 设备状态
  lastMaintenTime?: Date // 最近保养时间
  lastCheckTime?: Date // 最近点检时间
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** MES 设备台账导入 Response VO */
export interface MesDvMachineryImportRespVO {
  createCodes: string[] // 创建成功的设备编码数组
  updateCodes: string[] // 更新成功的设备编码数组
  failureCodes: Record<string, string> // 导入失败的设备集合，key 为设备编码，value 为失败原因
}

/** 查询设备分页 */
export const getMachineryPage = async (params: MesDvMachineryPageReqVO) => {
  return await request.get<PageResult<MesDvMachineryRespVO>>({
    url: `/mes/dv/machinery/page`,
    params
  })
}

/** 查询设备 */
export const getMachinery = async (id: number) => {
  return await request.get<MesDvMachineryRespVO | null>({ url: `/mes/dv/machinery/get?id=` + id })
}

/** 新增设备 */
export const createMachinery = async (data: MesDvMachinerySaveReqVO) => {
  return await request.post<number>({ url: `/mes/dv/machinery/create`, data })
}

/** 更新设备 */
export const updateMachinery = async (data: MesDvMachinerySaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/dv/machinery/update`, data })
}

/** 删除设备 */
export const deleteMachinery = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/dv/machinery/delete?id=` + id })
}

/** 导出设备 Excel */
export const exportMachinery = async (params: MesDvMachineryPageReqVO) => {
  return await request.download({ url: `/mes/dv/machinery/export-excel`, params })
}

/** 下载设备导入模板 */
export const importMachineryTemplate = async () => {
  return await request.download({ url: `/mes/dv/machinery/get-import-template` })
}

/** 导入设备 */
export const importMachinery = async (file: File, updateSupport: boolean) => {
  return await request.post<MesDvMachineryImportRespVO>({
    url: '/mes/dv/machinery/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
