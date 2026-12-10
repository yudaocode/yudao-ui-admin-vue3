import request from '@/config/axios'

/** MES 退货检验行分页 Request VO */
export interface MesQcRqcLinePageReqVO extends PageParam {
  rqcId?: number // 退货检验单 ID
}

/** MES 退货检验行 Response VO */
export interface MesQcRqcLineRespVO {
  id: number // 编号
  rqcId: number // 退货检验单 ID
  indicatorId: number // 检测指标 ID
  indicatorCode?: string // 检测指标编码
  indicatorName?: string // 检测指标名称
  indicatorType?: number // 检测指标类型
  tool?: string // 检测工具
  checkMethod?: string // 检测方法
  standardValue?: number // 标准值
  unitMeasureId?: number // 计量单位 ID
  unitMeasureName?: string // 计量单位名称
  maxThreshold?: number // 误差上限
  minThreshold?: number // 误差下限
  criticalQuantity?: number // 致命缺陷数量
  majorQuantity?: number // 严重缺陷数量
  minorQuantity?: number // 轻微缺陷数量
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询退货检验单行分页 */
export const getRqcLinePage = async (params: MesQcRqcLinePageReqVO) => {
  return await request.get<PageResult<MesQcRqcLineRespVO[]>>({
    url: `/mes/qc/rqc/line/page`,
    params
  })
}

/** 查询退货检验单行 */
export const getRqcLine = async (id: number) => {
  return await request.get<MesQcRqcLineRespVO>({ url: `/mes/qc/rqc/line/get?id=` + id })
}
