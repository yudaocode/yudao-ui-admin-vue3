import request from '@/config/axios'

/** 排行榜统计 Request VO */
export interface CrmStatisticsRankReqVO {
  deptId?: number // 部门 id
  userIds?: number[] // 负责人用户 id 集合
  times?: string[] // 时间范围
}

/** 排行榜统计 Response VO */
export interface CrmStatisticsRankRespVO {
  ownerUserId: number // 负责人编号
  nickname: string // 姓名
  deptName: string // 部门名称
  count: number // 数量
}

/** 查询合同金额排行榜 */
export const getContractPriceRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-contract-price-rank',
    params
  })
}

/** 查询回款金额排行榜 */
export const getReceivablePriceRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-receivable-price-rank',
    params
  })
}

/** 查询签约合同数量排行榜 */
export const getContractCountRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-contract-count-rank',
    params
  })
}

/** 查询产品销量排行榜 */
export const getProductSalesRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-product-sales-rank',
    params
  })
}

/** 查询新增客户数排行榜 */
export const getCustomerCountRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-customer-count-rank',
    params
  })
}

/** 查询新增联系人数排行榜 */
export const getContactsCountRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-contacts-count-rank',
    params
  })
}

/** 查询跟进次数排行榜 */
export const getFollowCountRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-follow-count-rank',
    params
  })
}

/** 查询跟进客户数排行榜 */
export const getFollowCustomerCountRank = async (params: CrmStatisticsRankReqVO) => {
  return await request.get<CrmStatisticsRankRespVO[]>({
    url: '/crm/statistics-rank/get-follow-customer-count-rank',
    params
  })
}
