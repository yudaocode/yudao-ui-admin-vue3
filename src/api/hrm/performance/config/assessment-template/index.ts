import request from '@/config/axios'

/** HRM 绩效考核模板指标 */
export interface HrmPerformanceAssessmentTemplateQuota {
  name?: string // 指标名称
  illustrate?: string // 指标说明
  standard?: string // 评分标准
  weight?: number // 指标权重
  scoreType?: number // 评分类型
  targetValue?: string // 默认目标值；完成率指标必须是大于 0 的数字
}

/** HRM 绩效考核模板维度 */
export interface HrmPerformanceAssessmentTemplateDimension {
  name?: string // 维度名称
  quotaType?: number // 指标类型
  weight?: number // 维度权重
  remark?: string // 备注
  allowEdit?: boolean // 是否允许员工编辑
  quotas?: HrmPerformanceAssessmentTemplateQuota[] // 考核指标列表
}

/** HRM 绩效考核配置 */
export interface AssessmentConfigVO {
  name: string // 模板名称
  scoreCalculation: number // 计分方式
  upperLimitType: number // 分数上限类型
  upperLimitScore: number // 分数上限
  dimensions?: HrmPerformanceAssessmentTemplateDimension[] // 考核维度列表
}

/** HRM 绩效考核模板分页 Request VO */
export interface HrmPerformanceAssessmentTemplatePageReqVO extends PageParam {
  name?: string // 模板名称，模糊匹配
}

/** HRM 绩效考核模板保存 Request VO */
export interface HrmPerformanceAssessmentTemplateSaveReqVO {
  id?: number // 模板编号
  name: string // 模板名称
  illustrate?: string // 模板说明
  scoreCalculation: number // 计分方式
  upperLimitType: number // 分数上限类型
  upperLimitScore: number // 分数上限
  dimensions: HrmPerformanceAssessmentTemplateDimension[] // 考核维度列表
}

/** HRM 绩效考核模板 Response VO */
export interface HrmPerformanceAssessmentTemplateRespVO {
  id: number // 模板编号
  name: string // 模板名称
  illustrate?: string // 模板说明
  scoreCalculation: number // 计分方式
  upperLimitType: number // 分数上限类型
  upperLimitScore: number // 分数上限
  dimensionCount?: number // 维度数量
  quotaCount?: number // 指标数量
  status?: number // 状态，参见 CommonStatusEnum 枚举
  dimensions: HrmPerformanceAssessmentTemplateDimension[] // 考核维度列表
  creator?: string // 创建人
  creatorName?: string // 创建人名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 新增绩效考核模板 */
export const createPerformanceAssessmentTemplate = async (
  data: HrmPerformanceAssessmentTemplateSaveReqVO
) => {
  return await request.post<number>({
    url: '/hrm/performance/assessment-template/create',
    data
  })
}

/** 更新绩效考核模板 */
export const updatePerformanceAssessmentTemplate = async (
  data: HrmPerformanceAssessmentTemplateSaveReqVO
) => {
  return await request.put<boolean>({
    url: '/hrm/performance/assessment-template/update',
    data
  })
}

/** 删除绩效考核模板 */
export const deletePerformanceAssessmentTemplate = async (id: number) => {
  return await request.delete<boolean>({
    url: '/hrm/performance/assessment-template/delete?id=' + id
  })
}

/** 批量删除绩效考核模板 */
export const deletePerformanceAssessmentTemplateList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/hrm/performance/assessment-template/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 获得绩效考核模板详情 */
export const getPerformanceAssessmentTemplate = async (id: number) => {
  return await request.get<HrmPerformanceAssessmentTemplateRespVO>({
    url: '/hrm/performance/assessment-template/get?id=' + id
  })
}

/** 查询绩效考核模板分页 */
export const getPerformanceAssessmentTemplatePage = async (
  params: HrmPerformanceAssessmentTemplatePageReqVO
) => {
  return await request.get<PageResult<HrmPerformanceAssessmentTemplateRespVO>>({
    url: '/hrm/performance/assessment-template/page',
    params
  })
}

/** 查询绩效考核模板精简列表 */
export const getSimplePerformanceAssessmentTemplateList = async () => {
  return await request.get<HrmPerformanceAssessmentTemplateRespVO[]>({
    url: '/hrm/performance/assessment-template/simple-list'
  })
}
