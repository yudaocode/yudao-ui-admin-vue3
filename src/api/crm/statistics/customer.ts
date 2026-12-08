import request from '@/config/axios'

/** CRM 数据统计的员工客户分析 Request VO */
export interface CrmStatisticsCustomerReqVO {
  deptId?: number // 部门 id
  userId?: number // 负责人用户 id
  userIds?: number[] // 负责人用户 id 集合
  interval?: number // 时间间隔类型，参见 DateIntervalEnum 枚举
  times?: string[] // 时间范围
}

/** CRM 数据统计的员工客户分析（按用户）基类 Response VO */
export interface CrmStatisticsCustomerByUserBaseRespVO {
  ownerUserId: number // 负责人编号
  ownerUserName: string // 负责人
}

/** CRM 客户总量分析(按日期) VO */
export interface CrmStatisticsCustomerSummaryByDateRespVO {
  time: string // 时间轴
  customerCreateCount: number // 新建客户数
  customerDealCount: number // 成交客户数
}

/** CRM 客户总量分析(按用户) VO */
export interface CrmStatisticsCustomerSummaryByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  customerCreateCount: number // 新建客户数
  customerDealCount: number // 成交客户数
  contractPrice: number // 合同总金额
  receivablePrice: number // 回款金额
}

/** CRM 跟进次数分析(按日期) VO */
export interface CrmStatisticsFollowUpSummaryByDateRespVO {
  time: string // 时间轴
  followUpRecordCount: number // 跟进次数
  followUpCustomerCount: number // 跟进客户数
}

/** CRM 跟进次数分析(按用户) VO */
export interface CrmStatisticsFollowUpSummaryByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  followUpRecordCount: number // 跟进次数
  followUpCustomerCount: number // 跟进客户数
}

/** CRM 跟进次数分析(按类型) VO */
export interface CrmStatisticsFollowUpSummaryByTypeRespVO {
  followUpType: number // 跟进类型
  followUpRecordCount: number // 跟进次数
}

/** CRM 客户转化率分析 VO */
export interface CrmStatisticsCustomerContractSummaryRespVO {
  customerName: string // 客户名称
  contractName: string // 合同名称
  totalPrice: number // 合同总金额
  receivablePrice: number // 回款金额
  industryId: number // 客户行业编号
  source: number // 客户来源编号
  ownerUserId: number // 负责人编号
  ownerUserName: string // 负责人
  creator: string // 创建人编号
  creatorUserName: string // 创建人
  createTime: Date // 创建时间
  orderDate: Date // 下单日期
}

/** CRM 公海客户分析(按日期) VO */
export interface CrmStatisticsPoolSummaryByDateRespVO {
  time: string // 时间轴
  customerPutCount: number // 进入公海客户数
  customerTakeCount: number // 公海领取客户数
}

/** CRM 公海客户分析(按用户) VO */
export interface CrmStatisticsPoolSummaryByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  customerPutCount: number // 进入公海客户数
  customerTakeCount: number // 公海领取客户数
}

/** CRM 客户成交周期分析(按日期) VO */
export interface CrmStatisticsCustomerDealCycleByDateRespVO {
  time: string // 时间轴
  customerDealCycle: number // 成交周期
}

/** CRM 成交周期分析(按用户) VO */
export interface CrmStatisticsCustomerDealCycleByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  customerDealCycle: number // 成交周期
  customerDealCount: number // 成交客户数
}

/** CRM 客户成交周期分析(按区域) VO */
export interface CrmStatisticsCustomerDealCycleByAreaRespVO {
  areaName: string // 省份名称
  customerDealCycle: number // 成交周期
  customerDealCount: number // 成交客户数
}

/** CRM 客户成交周期分析(按产品) VO */
export interface CrmStatisticsCustomerDealCycleByProductRespVO {
  productName: string // 产品名称
  customerDealCycle: number // 成交周期
  customerDealCount: number // 成交客户数
}

/** 客户总量分析(按日期) */
export const getCustomerSummaryByDate = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerSummaryByDateRespVO[]>({
    url: '/crm/statistics-customer/get-customer-summary-by-date',
    params
  })
}

/** 客户总量分析(按用户) */
export const getCustomerSummaryByUser = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerSummaryByUserRespVO[]>({
    url: '/crm/statistics-customer/get-customer-summary-by-user',
    params
  })
}

/** 客户跟进次数分析(按日期) */
export const getFollowUpSummaryByDate = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsFollowUpSummaryByDateRespVO[]>({
    url: '/crm/statistics-customer/get-follow-up-summary-by-date',
    params
  })
}

/** 客户跟进次数分析(按用户) */
export const getFollowUpSummaryByUser = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsFollowUpSummaryByUserRespVO[]>({
    url: '/crm/statistics-customer/get-follow-up-summary-by-user',
    params
  })
}

/** 获取客户跟进方式统计数 */
export const getFollowUpSummaryByType = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsFollowUpSummaryByTypeRespVO[]>({
    url: '/crm/statistics-customer/get-follow-up-summary-by-type',
    params
  })
}

/** 合同摘要信息(客户转化率页面) */
export const getContractSummary = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerContractSummaryRespVO[]>({
    url: '/crm/statistics-customer/get-contract-summary',
    params
  })
}

/** 获取客户公海分析(按日期) */
export const getPoolSummaryByDate = async (param: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsPoolSummaryByDateRespVO[]>({
    url: '/crm/statistics-customer/get-pool-summary-by-date',
    params: param
  })
}

/** 获取客户公海分析(按用户) */
export const getPoolSummaryByUser = async (param: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsPoolSummaryByUserRespVO[]>({
    url: '/crm/statistics-customer/get-pool-summary-by-user',
    params: param
  })
}

/** 获取客户成交周期(按日期) */
export const getCustomerDealCycleByDate = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerDealCycleByDateRespVO[]>({
    url: '/crm/statistics-customer/get-customer-deal-cycle-by-date',
    params
  })
}

/** 获取客户成交周期(按用户) */
export const getCustomerDealCycleByUser = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerDealCycleByUserRespVO[]>({
    url: '/crm/statistics-customer/get-customer-deal-cycle-by-user',
    params
  })
}

/** 获取客户成交周期(按区域) */
export const getCustomerDealCycleByArea = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerDealCycleByAreaRespVO[]>({
    url: '/crm/statistics-customer/get-customer-deal-cycle-by-area',
    params
  })
}

/** 获取客户成交周期(按产品) */
export const getCustomerDealCycleByProduct = async (params: CrmStatisticsCustomerReqVO) => {
  return await request.get<CrmStatisticsCustomerDealCycleByProductRespVO[]>({
    url: '/crm/statistics-customer/get-customer-deal-cycle-by-product',
    params
  })
}
