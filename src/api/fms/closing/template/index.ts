import request from '@/config/axios'

/** FMS 结账模板科目规则 Response VO */
export interface FmsClosingTemplateSubjectRuleRespVO {
  subjectId: number // 科目编号
  subjectCode: string // 科目编码
  digest: string // 摘要
  direction: number // 借贷方向
  amountRatio: number // 金额比例
}

/** FMS 结账模板 Response VO */
export interface FmsClosingTemplateRespVO {
  id: number // 模板编号
  accountSetId: number // 账套编号
  presetCode?: string // 系统预置编码
  name: string // 模板名称
  category: number // 模板分类
  periodEnd: boolean // 是否期末结转
  subjectId?: number // 来源科目编号
  formulaRule?: number // 取数规则
  timeType?: number // 取数时间类型
  subjects: FmsClosingTemplateSubjectRuleRespVO[] // 结转科目规则数组
  sort: number // 显示顺序
  createTime: Date // 创建时间
}

/** FMS 结账模板科目规则 Request VO */
export interface FmsClosingTemplateSubjectRuleSaveReqVO {
  subjectId: number // 科目编号
  digest: string // 摘要
  direction: number // 借贷方向，参见 FmsDebitCreditDirectionEnum 枚举
  amountRatio: number // 金额比例
}

/** FMS 结账模板保存 Request VO */
export interface FmsClosingTemplateSaveReqVO {
  id?: number // 模板编号
  accountSetId: number // 账套编号
  name: string // 模板名称
  category: number // 模板分类，参见 FmsClosingTemplateCategoryEnum 枚举
  periodEnd: boolean // 是否期末结转
  subjectId?: number // 来源科目编号
  formulaRule?: number // 取数规则，参见 FmsFormulaRuleEnum 枚举
  timeType?: number // 取数时间类型，参见 FmsClosingTimeTypeEnum 枚举
  subjects: FmsClosingTemplateSubjectRuleSaveReqVO[] // 结转科目规则数组
  sort: number // 显示顺序
}

/** 查询结账模板列表 */
export const getClosingTemplateList = async (accountSetId: number) => {
  return await request.get<FmsClosingTemplateRespVO[]>({
    url: '/fms/closing/template/list',
    params: { accountSetId }
  })
}

/** 新增结账模板 */
export const createClosingTemplate = async (data: FmsClosingTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/fms/closing/template/create', data })
}

/** 修改结账模板 */
export const updateClosingTemplate = async (data: FmsClosingTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/closing/template/update', data })
}

/** 删除结账模板 */
export const deleteClosingTemplate = async (accountSetId: number, id: number) => {
  return await request.delete<boolean>({
    url: '/fms/closing/template/delete',
    params: { accountSetId, id }
  })
}
