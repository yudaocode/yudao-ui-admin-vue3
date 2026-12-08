import request from '@/config/axios'

/** CRM 客户画像 Request VO */
export interface CrmStatisticsPortraitReqVO {
  deptId?: number // 部门 id
  userId?: number // 负责人用户 id
  userIds?: number[] // 负责人用户 id 集合
  times?: string[] // 时间范围
}

/** CRM 客户省份分析 VO */
export interface CrmStatisticCustomerAreaRespVO {
  areaId: number // 省份编号
  areaName: string // 省份名称
  customerCount: number // 客户个数
  dealCount: number // 成交个数
}

/** CRM 客户行业分析 VO */
export interface CrmStatisticCustomerIndustryRespVO {
  industryId: number // 客户行业ID
  customerCount: number // 客户个数
  dealCount: number // 成交个数
}

/** CRM 客户级别分析 VO */
export interface CrmStatisticCustomerLevelRespVO {
  level: number // 客户级别编号
  customerCount: number // 客户个数
  dealCount: number // 成交个数
}

/** CRM 客户来源分析 VO */
export interface CrmStatisticCustomerSourceRespVO {
  source: number // 客户来源编号
  customerCount: number // 客户个数
  dealCount: number // 成交个数
}

/** 获取客户行业统计数据 */
export const getCustomerIndustry = async (params: CrmStatisticsPortraitReqVO) => {
  return await request.get<CrmStatisticCustomerIndustryRespVO[]>({
    url: '/crm/statistics-portrait/get-customer-industry-summary',
    params
  })
}

/** 获取客户来源统计数据 */
export const getCustomerSource = async (params: CrmStatisticsPortraitReqVO) => {
  return await request.get<CrmStatisticCustomerSourceRespVO[]>({
    url: '/crm/statistics-portrait/get-customer-source-summary',
    params
  })
}

/** 获取客户级别统计数据 */
export const getCustomerLevel = async (params: CrmStatisticsPortraitReqVO) => {
  return await request.get<CrmStatisticCustomerLevelRespVO[]>({
    url: '/crm/statistics-portrait/get-customer-level-summary',
    params
  })
}

/** 获取客户地区统计数据 */
export const getCustomerArea = async (params: CrmStatisticsPortraitReqVO) => {
  return await request.get<CrmStatisticCustomerAreaRespVO[]>({
    url: '/crm/statistics-portrait/get-customer-area-summary',
    params
  })
}
