import request from '@/config/axios'

/** MES 质检方案-检测指标项分页 Request VO */
export interface MesQcTemplateIndicatorPageReqVO extends PageParam {
  templateId?: number // 质检方案ID
}

/** MES 质检方案-检测指标项新增/修改 Request VO */
export interface MesQcTemplateIndicatorSaveReqVO {
  id?: number // 编号
  templateId: number // 质检方案ID
  indicatorId: number // 质检指标ID
  checkMethod?: string // 检测方法
  standardValue?: number // 标准值
  unitMeasureId?: number // 计量单位ID
  thresholdMax?: number // 误差上限
  thresholdMin?: number // 误差下限
  docUrl?: string // 说明图URL
  remark?: string // 备注
}

/** MES 质检方案-检测指标项 Response VO */
export interface MesQcTemplateIndicatorRespVO {
  id: number // 编号
  templateId: number // 质检方案ID
  indicatorId: number // 质检指标ID
  checkMethod?: string // 检测方法
  standardValue?: number // 标准值
  unitMeasureId?: number // 计量单位ID
  thresholdMax?: number // 误差上限
  thresholdMin?: number // 误差下限
  docUrl?: string // 说明图URL
  remark?: string // 备注
  createTime: Date // 创建时间
  indicatorCode?: string // 检测项编码
  indicatorName?: string // 检测项名称
  indicatorType?: number // 检测项类型
  indicatorTool?: string // 检测工具
  unitMeasureName?: string // 计量单位名称
}

/** 查询质检方案-检测指标项分页 */
export const getTemplateIndicatorPage = async (params: MesQcTemplateIndicatorPageReqVO) => {
  return await request.get<PageResult<MesQcTemplateIndicatorRespVO[]>>({
    url: `/mes/qc/template/indicator/page`,
    params
  })
}

/** 查询质检方案-检测指标项 */
export const getTemplateIndicator = async (id: number) => {
  return await request.get<MesQcTemplateIndicatorRespVO>({
    url: `/mes/qc/template/indicator/get?id=` + id
  })
}

/** 新增质检方案-检测指标项 */
export const createTemplateIndicator = async (data: MesQcTemplateIndicatorSaveReqVO) => {
  return await request.post<number>({ url: `/mes/qc/template/indicator/create`, data })
}

/** 更新质检方案-检测指标项 */
export const updateTemplateIndicator = async (data: MesQcTemplateIndicatorSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/qc/template/indicator/update`, data })
}

/** 删除质检方案-检测指标项 */
export const deleteTemplateIndicator = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/qc/template/indicator/delete?id=` + id })
}
