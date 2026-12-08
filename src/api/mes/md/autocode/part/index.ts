import request from '@/config/axios'

/** MES 编码规则组成新增/修改 Request VO */
export interface MesMdAutoCodePartSaveReqVO {
  id?: number // 分段 ID
  ruleId: number // 规则 ID
  sort: number // 分段序号
  type: number // 分段类型
  length: number // 分段长度
  dateFormat?: string // 日期格式
  fixCharacter?: string // 固定字符
  serialStartNo?: number // 流水号起始值
  serialStep?: number // 流水号步长
  cycleFlag?: boolean // 流水号是否循环
  cycleMethod?: number // 循环方式
  remark?: string // 备注
}

/** MES 编码规则组成 Response VO */
export interface MesMdAutoCodePartRespVO {
  id: number // 分段 ID
  ruleId: number // 规则 ID
  sort: number // 分段序号
  type: number // 分段类型
  length: number // 分段长度
  dateFormat?: string // 日期格式
  fixCharacter?: string // 固定字符
  serialStartNo?: number // 流水号起始值
  serialStep?: number // 流水号步长
  cycleFlag?: boolean // 流水号是否循环
  cycleMethod?: number // 循环方式
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询编码规则分段详情 */
export const getAutoCodePart = async (id: number) => {
  return await request.get<MesMdAutoCodePartRespVO>({ url: `/mes/md/auto-code-part/get?id=` + id })
}

/** 查询编码规则分段列表 */
export const getAutoCodePartListByRuleId = async (ruleId: number) => {
  return await request.get<MesMdAutoCodePartRespVO[]>({ url: `/mes/md/auto-code-part/list-by-rule-id?ruleId=` + ruleId })
}

/** 新增编码规则分段 */
export const createAutoCodePart = async (data: MesMdAutoCodePartSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md/auto-code-part/create`, data })
}

/** 修改编码规则分段 */
export const updateAutoCodePart = async (data: MesMdAutoCodePartSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md/auto-code-part/update`, data })
}

/** 删除编码规则分段 */
export const deleteAutoCodePart = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md/auto-code-part/delete?id=` + id })
}
