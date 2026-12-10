import request from '@/config/axios'

/** MES 计量单位分页 Request VO */
export interface MesMdUnitMeasurePageReqVO extends PageParam {
  code?: string // 单位编码
  name?: string // 单位名称
  status?: number // 状态
}

/** MES 计量单位新增/修改 Request VO */
export interface MesMdUnitMeasureSaveReqVO {
  id?: number // 单位编号
  code: string // 单位编码
  name: string // 单位名称
  primaryFlag: boolean // 是否主单位
  primaryId?: number // 主单位编号
  changeRate?: number // 与主单位换算比例
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** MES 计量单位 Response VO */
export interface MesMdUnitMeasureRespVO {
  id: number // 单位编号
  code: string // 单位编码
  name: string // 单位名称
  primaryFlag: boolean // 是否主单位
  primaryId?: number // 主单位编号
  changeRate?: number // 与主单位换算比例
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询计量单位分页 */
export const getUnitMeasurePage = async (params: MesMdUnitMeasurePageReqVO) => {
  return await request.get<PageResult<MesMdUnitMeasureRespVO[]>>({
    url: `/mes/md/unit-measure/page`,
    params
  })
}

/** 查询计量单位精简列表 */
export const getSimpleUnitMeasureList = async () => {
  return await request.get<MesMdUnitMeasureRespVO[]>({ url: `/mes/md/unit-measure/simple-list` })
}

/** 查询计量单位 */
export const getUnitMeasure = async (id: number) => {
  return await request.get<MesMdUnitMeasureRespVO>({ url: `/mes/md/unit-measure/get?id=` + id })
}

/** 新增计量单位 */
export const createUnitMeasure = async (data: MesMdUnitMeasureSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/unit-measure/create`, data })
}

/** 更新计量单位 */
export const updateUnitMeasure = async (data: MesMdUnitMeasureSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/unit-measure/update`, data })
}

/** 删除计量单位 */
export const deleteUnitMeasure = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/unit-measure/delete?id=` + id })
}

/** 导出计量单位 Excel */
export const exportUnitMeasure = async (params: MesMdUnitMeasurePageReqVO) => {
  return await request.download({ url: `/mes/md/unit-measure/export-excel`, params })
}
